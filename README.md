# 净心 · PureMind

适用于 Chrome 的成人网站过滤扩展。使用本地域名规则和关键词检测，支持自定义黑白名单、Google 安全搜索参数、关闭前冷静期和一分钟呼吸练习。

![净心拦截页面](Chrome-Store/01-blocked.png)

## 本地安装

1. 下载并解压本仓库，或使用 Git 克隆。
2. 打开 Chrome 的 `chrome://extensions/`，开启开发者模式。
3. 选择「加载已解压的扩展程序」，选中 [PureMind-Chrome](PureMind-Chrome/) 文件夹。安装后刷新已打开的网页。

在设置中把 `example.org` 加入黑名单即可测试拦截。默认降低保护需等待 5 分钟后再次确认。过滤可能误判或漏判，不能识别图片和视频内容。

- [安装与使用](PureMind-Chrome/安装与使用.md)
- [隐私政策](Chrome-Store/privacy.html)
- [商店提交包 1.0.0](Chrome-Store/PureMind-1.0.0.zip)
- [设置界面](Chrome-Store/02-settings.png) · [冷静期](Chrome-Store/03-delay.png)

## 规则与许可

内置 [HaGeZi NSFW](https://github.com/hagezi/dns-blocklists#nsfw) 域名快照。执行 `node PureMind-Chrome/build.cjs` 可从域名文件重新生成静态规则。项目按 [GPL-3.0](LICENSE) 分发。
