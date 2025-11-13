import { NextResponse } from 'next/server';
import { supabase } from '../../../lib/supabase';

export async function GET() {
  try {
    // Check if Supabase client is initialized
    if (!supabase) {
      return NextResponse.json({
        success: false,
        error: 'Supabase client not initialized',
        env: {
          hasUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
          hasKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
          url: process.env.NEXT_PUBLIC_SUPABASE_URL?.substring(0, 20) + '...',
        }
      }, { status: 500 });
    }

    // Try to query the user_profiles table
    const { data, error } = await supabase
      .from('user_profiles')
      .select('count')
      .limit(1);

    if (error) {
      return NextResponse.json({
        success: false,
        error: error.message,
        hint: error.hint,
        details: error.details,
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Supabase is working!',
      tableExists: true,
    });
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      error: error.message,
    }, { status: 500 });
  }
}
