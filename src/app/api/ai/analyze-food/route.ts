import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { createClaudeClient } from '@/lib/claude/client';
import { FOOD_ANALYSIS_SYSTEM_PROMPT, parseFoodAnalysisResponse } from '@/lib/claude/food-analysis';
import { FoodAnalysisRequest, FoodAnalysisResponse } from '@/types/ai';

export async function POST(request: NextRequest) {
  try {
    // Get user session
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          },
        },
      }
    );

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Parse request body
    const body = (await request.json()) as FoodAnalysisRequest;
    const { imageBase64, mimeType } = body;

    // Validate inputs
    if (!imageBase64 || !mimeType) {
      return NextResponse.json(
        { error: 'Missing imageBase64 or mimeType' },
        { status: 400 }
      );
    }

    // Check image size (base64 size check)
    const sizeInBytes = (imageBase64.length * 3) / 4; // Rough estimate
    if (sizeInBytes > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'Image too large (max 5MB)' },
        { status: 413 }
      );
    }

    // Call Claude API with vision
    const anthropic = createClaudeClient();

    const response = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1024,
      system: [
        {
          type: 'text',
          text: FOOD_ANALYSIS_SYSTEM_PROMPT,
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: mimeType as 'image/jpeg' | 'image/png' | 'image/webp',
                data: imageBase64,
              },
            },
            {
              type: 'text',
              text: '画像の食事を分析して、含まれる食品と栄養素をJSON形式で教えてください。',
            },
          ],
        },
      ],
    });

    // Extract text response
    const textContent = response.content.find((c) => c.type === 'text');
    if (!textContent || textContent.type !== 'text') {
      throw new Error('No text response from Claude');
    }

    // Parse the response
    const analysisResult = parseFoodAnalysisResponse(textContent.text);

    // Log the analysis
    await supabase.from('ai_analysis_logs').insert({
      user_id: user.id,
      image_url: '', // We don't store the image directly in this version
      raw_response: { message: response },
      parsed_result: analysisResult,
      was_confirmed: false,
    });

    const result: FoodAnalysisResponse = {
      success: true,
      result: analysisResult,
    };

    return NextResponse.json(result);
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    console.error('Food analysis error:', error);

    const result: FoodAnalysisResponse = {
      success: false,
      error: errorMessage,
    };

    return NextResponse.json(result, { status: 500 });
  }
}
