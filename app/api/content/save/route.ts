import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

export async function POST(request: NextRequest) {
  try {
    const { level, type, items } = await request.json();
    
    if (!level || !type || !Array.isArray(items)) {
      return NextResponse.json(
        { error: 'Missing level, type, or items parameter' },
        { status: 400 }
      );
    }

    const filePath = path.join(process.cwd(), 'data', 'questions', level, `${type}.json`);
    const dirPath = path.dirname(filePath);
    
    // 确保目录存在
    await fs.mkdir(dirPath, { recursive: true });
    
    // 写入文件
    await fs.writeFile(filePath, JSON.stringify(items, null, 2), 'utf-8');
    
    return NextResponse.json({ 
      success: true, 
      message: `Content saved: ${level}/${type} (${items.length} items)` 
    });
  } catch (error) {
    console.error('Error saving content:', error);
    return NextResponse.json(
      { error: 'Failed to save content' },
      { status: 500 }
    );
  }
}
