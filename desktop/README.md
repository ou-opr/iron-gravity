# 铁引力 Windows 桌面版

## 使用

双击单文件程序 `铁引力.exe`。需要 Windows x64、.NET Framework 4.8 和 Microsoft Edge WebView2 运行时。无需安装 Node、解压站点或手动启动服务。首次启动会把原生 WebView2 加载组件写入当前用户目录，其余页面、图解及脚本都从 EXE 内部读取。视频及站外链接需要网络，外部网页交给默认浏览器。

- 数据入口位于导航栏底部，快捷键为 Ctrl + Shift + B。Ctrl + K 搜索，Ctrl + P 打印，F11 切换全屏。
- 从网页迁移时，先在原来使用的浏览器和原地址打开「训练日志 → 数据管理 → 导出 JSON 备份」。在桌面版点击「数据 → 检查与导入备份」，核对覆盖清单并确认。若桌面版已有数据，先单独备份一份。CSV 只用于分析。
- 本机恢复点默认关闭。开启后立即保存一份，保存训练或体测时再创建新版本，最多保留 5 份。可点击日期检查并选择恢复类别，清理本机数据前仍需导出 JSON。
- 桌面版的用户数据在 `%LOCALAPPDATA%\IronGravity\UserData`，程序组件在 `%LOCALAPPDATA%\IronGravity\Runtime`。更换同一 Windows 账户下的 EXE 路径不影响记录。复制 EXE 不会带走个人数据。换电脑时请使用 JSON 迁移。
- 「•••」中可查看应用说明和第三方许可。当前 EXE 为本地构建，未使用商业代码签名证书。

## 开发与验证

在 Windows x64 上使用 PowerShell 7 和系统 C# 编译器。首次构建从 NuGet 下载锁定版本的 WebView2 SDK 并校验 SHA-256。构建缓存位于 `%LOCALAPPDATA%\IronGravityBuild`。

```powershell
npm run build
npm run test:offline
.\desktop\build.ps1 -Test
```

默认输出到 `%LOCALAPPDATA%\IronGravityBuild\bin\IronGravity.exe`。也可以使用 `-Output` 指定输出文件。打包器只读取离线清单、桌面端代码和必要许可。主程序在内存中响应应用专用地址，禁用网页版的离线缓存注册，避免升级后继续使用旧脚本。

`-Test` 连续启动三个实际 EXE 进程，使用独立的临时测试配置，检查十个页面、训练保存、草稿重启恢复、三种导出、JSON 备份可读性、空白配置导入、取消与异常草稿跳过、本机恢复点和许可。测试中的文件直接写入检查目录，日常运行时会弹出系统另存为窗口。
