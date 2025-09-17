import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

export async function POST(request: NextRequest) {
  try {
    const { level, type } = await request.json();
    
    if (!level || !type) {
      return NextResponse.json(
        { error: 'Missing level or type parameter' },
        { status: 400 }
      );
    }

    const filePath = path.join(process.cwd(), 'data', 'questions', level, `${type}.json`);
    
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      const items = JSON.parse(content);
      return NextResponse.json({ items });
    } catch (error) {
      // 文件不存在，返回空数组
      return NextResponse.json({ items: [] });
    }
  } catch (error) {
    console.error('Error reading content:', error);
    return NextResponse.json(
      { error: 'Failed to read content' },
      { status: 500 }
    );
  }
}
