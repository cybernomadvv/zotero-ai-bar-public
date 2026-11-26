# 本地优先翻译

在 Zotero 中打开 PDF，前往 **设置 → zotero AI bar → 翻译**，开启 **自动悬浮翻译**。选中文字后，译文会显示在划词工具栏下方。翻译目标可在同一页设置为简体或繁体中文。

插件优先复用当前论文已保存的译文和术语。单词和短语可查询 ECDICT，英译中段落可使用本地 OPUS-MT INT8 模型。全文翻译和手动重新翻译仍可使用已配置的 AI 服务商。

## 安装离线资源

在仓库根目录打开终端，使用 Python 3.12 或 3.13。首次准备资源需要联网下载公开词典和模型。

```sh
python -m venv .local-runtime/venv
# macOS / Linux
.local-runtime/venv/bin/python -m pip install -r scripts/local-translation-requirements.txt
# Windows 替换为 .local-runtime\venv\Scripts\python.exe
python scripts/prepare-offline-assets.py
```

通过 Zotero 的 **帮助 → 故障排除信息** 找到配置目录（包含 `prefs.js`），退出 Zotero 后执行：

```sh
python scripts/install-offline-assets.py --profile "/path/to/Zotero/profile"
```

重启 Zotero，选择英文段落测试浮层。插件按需启动仅监听 `127.0.0.1` 的本地翻译服务。服务空闲后自动退出。

词典数据来自 [ECDICT](https://github.com/skywind3000/ECDICT)，采用 MIT 许可证。模型来源与许可证随准备脚本下载的模型文件一并保存。
