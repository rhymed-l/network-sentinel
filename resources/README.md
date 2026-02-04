# 应用图标资源

此目录用于存放应用打包所需的图标文件。

## 需要准备的图标文件

### 1. icon.png
- **用途**: Linux 应用图标
- **尺寸**: 512x512 或 1024x1024 像素
- **格式**: PNG，建议透明背景

### 2. icon.ico
- **用途**: Windows 应用图标
- **尺寸**: 256x256 像素（包含多个尺寸: 16, 32, 48, 256）
- **格式**: ICO
- **转换工具**: https://www.icoconverter.com/

### 3. icon.icns
- **用途**: macOS 应用图标
- **尺寸**: 1024x1024 像素
- **格式**: ICNS
- **转换工具**: https://cloudconvert.com/png-to-icns

## 快速准备

1. 准备一个高质量的 PNG 图标 (1024x1024，透明背景)
2. 将其命名为 `icon.png` 并放入此目录
3. 使用上述在线工具转换为 `.ico` 和 `.icns` 格式
4. 将所有三个文件放入此目录

## 文件结构

```
resources/
├── icon.png     # Linux 图标 (必需)
├── icon.ico     # Windows 图标 (必需)
├── icon.icns    # macOS 图标 (必需)
└── alarm.wav    # 警报声音
```

## 临时解决方案

如果暂时没有准备图标，可以：

1. 临时注释掉 `package.json` 中的图标配置
2. 或者使用在线图标生成器创建简单图标：
   - https://www.flaticon.com/
   - https://icon-icons.com/
   - https://www.iconfinder.com/

## 图标设计建议

- 使用简洁的设计，避免过多细节
- 确保在小尺寸下仍然清晰可辨
- 使用透明背景
- 颜色对比度要高
- 符合各平台的设计规范
