import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';

// 测试端点，用于验证 TTS 功能
export async function GET() {
  const tests = [];
  
  // 1. 检查环境变量
  const envVars = {
    PIPER_BIN: process.env.PIPER_BIN || 'python',
    PIPER_MODEL_PATH: process.env.PIPER_MODEL_PATH,
    USE_PYTHON_PIPER: process.env.USE_PYTHON_PIPER !== 'false',
    NODE_ENV: process.env.NODE_ENV,
  };
  tests.push({ name: 'Environment Variables', status: 'ok', data: envVars });
  
  // 2. 检查 Python 可用性
  try {
    const pythonTest = await new Promise<string>((resolve, reject) => {
      const child = spawn('python', ['--version'], { stdio: 'pipe' });
      let output = '';
      
      child.stdout.on('data', (data) => output += data.toString());
      child.stderr.on('data', (data) => output += data.toString());
      
      child.on('close', (code) => {
        if (code === 0) resolve(output.trim());
        else reject(new Error(`Python not found, exit code: ${code}`));
      });
      
      child.on('error', reject);
    });
    
    tests.push({ name: 'Python Availability', status: 'ok', data: pythonTest });
  } catch (error: any) {
    tests.push({ name: 'Python Availability', status: 'error', data: error.message });
  }
  
  // 3. 检查 Piper 模块
  try {
    const piperTest = await new Promise<string>((resolve, reject) => {
      const child = spawn('python', ['-c', 'import piper; print("Piper module available")'], { stdio: 'pipe' });
      let output = '';
      let error = '';
      
      child.stdout.on('data', (data) => output += data.toString());
      child.stderr.on('data', (data) => error += data.toString());
      
      child.on('close', (code) => {
        if (code === 0) resolve(output.trim());
        else reject(new Error(`${error || 'Piper module not found'}`));
      });
      
      child.on('error', reject);
    });
    
    tests.push({ name: 'Piper Module', status: 'ok', data: piperTest });
  } catch (error: any) {
    tests.push({ name: 'Piper Module', status: 'error', data: error.message });
  }
  
  // 4. 检查 Piper 命令行工具
  try {
    const piperCLITest = await new Promise<string>((resolve, reject) => {
      const child = spawn('python', ['-m', 'piper', '--help'], { stdio: 'pipe' });
      let output = '';
      let error = '';
      
      child.stdout.on('data', (data) => output += data.toString());
      child.stderr.on('data', (data) => error += data.toString());
      
      child.on('close', (code) => {
        if (code === 0) resolve('Piper CLI available');
        else reject(new Error(`${error || 'Piper CLI not working'}`));
      });
      
      child.on('error', reject);
    });
    
    tests.push({ name: 'Piper CLI', status: 'ok', data: piperCLITest });
  } catch (error: any) {
    tests.push({ name: 'Piper CLI', status: 'error', data: error.message });
  }
  
  // 总结
  const summary = {
    totalTests: tests.length,
    passed: tests.filter(t => t.status === 'ok').length,
    failed: tests.filter(t => t.status === 'error').length,
    piperAvailable: tests.find(t => t.name === 'Piper CLI')?.status === 'ok',
    recommendations: [] as string[]
  };
  
  if (summary.failed > 0) {
    summary.recommendations.push('部分测试失败，建议检查环境配置');
    
    if (tests.find(t => t.name === 'Python Availability')?.status === 'error') {
      summary.recommendations.push('请确保 Python 已正确安装并在 PATH 中');
    }
    
    if (tests.find(t => t.name === 'Piper Module')?.status === 'error') {
      summary.recommendations.push('请运行: pip install piper-tts');
    }
  } else {
    summary.recommendations.push('所有测试通过，Piper TTS 应该可以正常工作');
  }
  
  return NextResponse.json({
    success: summary.passed > summary.failed,
    timestamp: new Date().toISOString(),
    summary,
    tests
  }, { 
    status: summary.failed > 0 ? 500 : 200 
  });
}

export async function POST(request: NextRequest) {
  try {
    const { text = '测试语音合成' } = await request.json();
    
    // 简单的测试合成（不使用文件输出）
    const result = await new Promise<{ success: boolean; output: string; error?: string }>((resolve) => {
      const child = spawn('python', ['-c', `
import sys
try:
    import piper
    print("Piper module loaded successfully")
    print("Text to synthesize: ${text}")
    print("Status: Ready for synthesis")
    sys.exit(0)
except ImportError as e:
    print(f"Error: {e}")
    sys.exit(1)
except Exception as e:
    print(f"Unexpected error: {e}")
    sys.exit(2)
`], { stdio: 'pipe' });
      
      let output = '';
      let error = '';
      
      child.stdout.on('data', (data) => output += data.toString());
      child.stderr.on('data', (data) => error += data.toString());
      
      child.on('close', (code) => {
        resolve({
          success: code === 0,
          output: output || error,
          error: code !== 0 ? `Exit code: ${code}` : undefined
        });
      });
      
      child.on('error', (err) => {
        resolve({
          success: false,
          output: '',
          error: err.message
        });
      });
    });
    
    return NextResponse.json({
      success: result.success,
      text,
      output: result.output,
      error: result.error,
      timestamp: new Date().toISOString()
    });
    
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}
