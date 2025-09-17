# Piper TTS 配置指南

## 🎵 Piper TTS 集成说明

本项目已成功集成 Piper TTS 作为 Web Speech API 的替代方案，提供高质量的中文语音合成功能。

## 📋 功能特性

✅ **后端 API**: `/api/tts/piper` - 完整的 Piper TTS API 端点
✅ **引擎切换**: 自动在 Piper 和 Web Speech API 之间切换
✅ **缓存系统**: SHA1 基于文本的音频缓存，提升性能
✅ **并发管理**: 限制同时运行的 Piper 进程数量
✅ **错误处理**: 完善的错误处理和自动降级
✅ **UI 集成**: QuestionShell 和 AudioBar 组件已更新支持 TTS

## 🚀 安装配置

### 1. 下载 Piper

从官方 GitHub 仓库下载 Piper：
```bash
# Windows
https://github.com/rhasspy/piper/releases/download/v1.2.0/piper_windows_amd64.tar.gz

# Linux
https://github.com/rhasspy/piper/releases/download/v1.2.0/piper_linux_x86_64.tar.gz

# macOS
https://github.com/rhasspy/piper/releases/download/v1.2.0/piper_macos_x64.tar.gz
```

### 2. 下载中文语音模型

推荐的中文模型：
```bash
# 华燕模型（推荐）
https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/zh_CN/zh_CN-huayan-medium.onnx
https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/zh_CN/zh_CN-huayan-medium.onnx.json

# 小燕模型
https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/zh_CN/zh_CN-xiaoyan-medium.onnx
https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/zh_CN/zh_CN-xiaoyan-medium.onnx.json
```

### 3. 配置环境变量

复制 `.env.example` 为 `.env.local` 并修改：

```env
# Windows 示例
PIPER_EXECUTABLE=C:/tools/piper/piper.exe
PIPER_MODEL_PATH=C:/tools/piper/models/zh_CN-huayan-medium.onnx

# Linux/Mac 示例
PIPER_EXECUTABLE=/usr/local/bin/piper
PIPER_MODEL_PATH=/usr/local/share/piper/models/zh_CN-huayan-medium.onnx
```

### 4. 测试配置

访问测试页面验证配置：
```
http://localhost:3000/test-piper
```

## 🔧 技术实现

### API 端点
- **路径**: `POST /api/tts/piper`
- **输入**: `{ text: string, voice?: string }`
- **输出**: WAV 音频流

### 音频引擎
```typescript
// 使用新的 TTS 系统
import { ttsPlayZh } from '@/lib/audio';

// 自动选择最佳引擎（Piper 优先，Web Speech 降级）
await ttsPlayZh('你好，这是测试');
```

### 缓存机制
- 位置: `.next/cache/tts/`
- 键值: SHA1(text + voice)
- 去重: 60秒内相同请求直接返回

### 并发控制
- 最大进程: 3个同时运行的 Piper 实例
- 队列: 超出限制时排队等待

## 🎯 使用场景

1. **QuestionShell**: 提示按钮 TTS 播放
2. **AudioBar**: 文本内容 TTS 播放
3. **跟读练习**: 语音示范播放
4. **通用语音**: 任意中文文本转语音

## 🔍 故障排除

### 常见问题

1. **"Piper executable not found"**
   - 检查 `PIPER_EXECUTABLE` 路径是否正确
   - 确认文件存在且有执行权限

2. **"Model file not found"**
   - 检查 `PIPER_MODEL_PATH` 路径是否正确
   - 确认 .onnx 文件存在

3. **"spawn ENOENT"**
   - Windows: 检查路径中是否包含空格，使用引号包围
   - 确认 Piper 可执行文件版本兼容

4. **音频播放失败**
   - 检查浏览器音频权限
   - 确认网络连接正常

### 调试模式

开启详细日志：
```bash
# 开发环境会显示详细的 Piper 调用信息
npm run dev
```

### 手动测试

命令行测试 Piper：
```bash
# Windows
C:/path/to/piper.exe --model C:/path/to/model.onnx --output_file test.wav < input.txt

# Linux/Mac
echo "测试文本" | /path/to/piper --model /path/to/model.onnx --output_file test.wav
```

## 📊 性能优化

1. **缓存**: 重复文本直接从缓存读取
2. **并发**: 限制同时进程避免系统负载
3. **降级**: Piper 失败时自动切换到 Web Speech API
4. **内存**: 及时清理 Blob URL 避免内存泄漏

## 🔄 更新日志

- ✅ 创建 `/api/tts/piper` API 端点
- ✅ 重构 `audio.ts` 支持引擎切换  
- ✅ 更新 QuestionShell TTS 集成
- ✅ 更新 AudioBar TTS 支持
- ✅ 移除客户端 fs 依赖，使用 API 路由
- ✅ 添加测试页面和配置指南

## 🎉 完成状态

Piper TTS 集成已完成！系统现在具备：
- 高质量中文语音合成
- 自动引擎切换和降级  
- 完善的缓存和并发管理
- 无缝的 UI 集成体验
