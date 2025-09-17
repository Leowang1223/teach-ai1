import Script from 'next/script';

export default function TestPiperPage() {
  return (
    <div className="container mx-auto p-8">
      <h1 className="text-3xl font-bold mb-6">🎵 Piper TTS 测试页面</h1>
      
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
        <h2 className="text-xl font-semibold mb-4 text-blue-800">测试说明</h2>
        <ul className="space-y-2 text-blue-700">
          <li>• 此页面用于测试 Piper TTS 功能是否正常工作</li>
          <li>• 请确保已正确配置 Piper 可执行文件和模型</li>
          <li>• 测试按钮位于页面右上角</li>
          <li>• 测试结果会显示在测试面板中</li>
        </ul>
      </div>

      <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
        <h2 className="text-xl font-semibold mb-4">环境配置检查</h2>
        <div className="space-y-3 text-sm">
          <div>
            <strong>PIPER_EXECUTABLE:</strong> 
            <code className="ml-2 bg-gray-200 px-2 py-1 rounded">
              {process.env.PIPER_EXECUTABLE || '未设置'}
            </code>
          </div>
          <div>
            <strong>PIPER_MODEL_PATH:</strong> 
            <code className="ml-2 bg-gray-200 px-2 py-1 rounded">
              {process.env.PIPER_MODEL_PATH || '未设置'}
            </code>
          </div>
        </div>
      </div>

      <Script src="/test-piper.js" strategy="afterInteractive" />
    </div>
  );
}
