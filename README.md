# 答题助手后端

## 📦 发布说明

### 版本信息
- **版本**: 1.0.0
- **Node.js**: >=18.0.0
- **更新日期**: 2026-05-08

### 发布内容
- ✅ 修复编码问题（支持 UTF-8/GBK 自动检测）
- ✅ 简化前端界面（去除动画效果）
- ✅ 优化启动脚本
- ✅ 清理临时文件
- ✅ 添加生产环境配置

## 🚀 快速启动

### 方式一：直接运行
```bash
cd publish
npm install
node index.js
```

### 方式二：使用脚本
```bash
# Windows
start.bat

# PowerShell
start.ps1
```

## 🌐 访问地址

- **本地访问**: http://localhost:3000/index.html
- **局域网访问**: http://你的IP:3000/index.html

## 📋 功能说明

1. **答题助手** - 粘贴网页源码获取答案
2. **题库转换** - 转换Excel/网页导出的题库
3. **导入题库** - 转换后可一键导入题库（自动查重）

## ⚙️ 配置文件

### 主要配置
- `question_bank.json` - 题库数据（已清空，需重新导入）
- `question_bank_backup.json` - 备份的原题库数据
- `题库导入/` - 放入待导入的txt文件

### 环境变量配置
```bash
# 匹配相似度调节（0~1，默认0.35）
export FUSE_THRESHOLD=0.28

# 生产环境配置
export NODE_ENV=production
export ALLOWED_ORIGINS="https://yourdomain.com,https://www.yourdomain.com"

# 端口配置（默认3000）
export PORT=3000
```

## 📁 题库导入

### 自动导入
将txt文件放入 `题库导入/` 目录，重启服务会自动导入

### 手动导入
1. 使用"题库转换"功能转换格式
2. 点击"导入题库"按钮

## 🔧 开发配置

### 安装依赖
```bash
npm install
```

### 开发模式
```bash
NODE_ENV=development node index.js
```

### 生产模式
```bash
NODE_ENV=production node index.js
```

## 📝 使用说明

### 答题助手
1. 复制网页源码
2. 粘贴到文本框
3. 点击"发送解析"
4. 查看匹配结果

### 题库转换
1. 选择导入模式（转换/直接）
2. 选择文件编码（GBK/UTF-8）
3. 选择转换格式
4. 点击"转换"
5. 下载或导入结果

## 🛠️ 故障排除

### 常见问题
1. **端口占用**: 检查是否有其他程序占用3000端口
2. **编码问题**: 确保文件编码正确选择
3. **依赖问题**: 重新执行 `npm install`
4. **权限问题**: 确保有写入权限

### 日志文件
- `server.log` - 服务运行日志（自动清理）
- `error.log` - 错误日志

## 📄 许可证
ISC License

## 🤝 支持
如有问题，请检查日志文件或重新启动服务。

## 访问地址

- 本地访问: http://localhost:3000/index.html
- 局域网访问: http://你的IP:3000/index.html

## 功能说明

1. **答题助手** - 粘贴网页源码获取答案
2. **题库转换** - 转换Excel/网页导出的题库
3. **导入题库** - 转换后可一键导入题库（自动查重）

## 题库导入

将txt文件放入 `题库导入/` 目录，重启服务会自动导入

## 配置文件

- question_bank.json - 题库数据
- 题库导入/ - 放入待导入的txt文件

## 今日改动（2026-04-29）

1. **匹配优化**：后端引入 `fuse.js`，`findAnswerWithOption` 改为题干模糊匹配（替代原关键词首命中）。
2. **相似度可调**：新增环境变量 `FUSE_THRESHOLD`（范围 `0~1`，默认 `0.35`，越小越严格，越大越宽松）。
3. **启动提示**：服务启动完成后会输出当前“匹配相似度”。

### PowerShell 调节示例

```powershell
$env:FUSE_THRESHOLD=0.28
node index.js
```

恢复默认：

```powershell
Remove-Item Env:FUSE_THRESHOLD
node index.js
```
