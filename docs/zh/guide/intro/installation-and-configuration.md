# 安装桌面端

## 系统要求

当前桌面安装包面向 Windows x64。发布页见 [vnweb releases](https://github.com/Halory-Ito/vnweb/releases)。

## 安装步骤

1. 打开发布页，展开 **Assets**，下载文件名以 `_x64-setup.exe` 结尾的安装包。
2. 运行安装包，按提示完成安装。
3. 从 Windows 开始菜单启动 **vnweb**。
4. 首次启动需要初始化本地服务，等待主页加载完成即可。

## 命令行工具

桌面端安装后，`vnweb.exe` 会被加入系统 `PATH`，可在任意终端中调用：

| 命令 | 说明 |
| --- | --- |
| `vnweb` | 打开桌面端 |
| `vnweb --help` | 查看完整命令列表 |
| `vnweb start [目标]` | 启动游戏并开始计时。目标可为游戏 ID 或名称关键字；省略目标时启动最近一次运行的游戏 |
| `vnweb list game`（别名 `ls g`） | 列出游戏库，支持 `-p <页码>` 与 `-s <每页条数>`，默认每页 20 条 |
| `vnweb list collection`（别名 `ls c`） | 列出收藏夹 |
| `vnweb list search <关键字>`（别名 `ls f`） | 按名称、别名或开发商搜索游戏 |
| `vnweb list open <收藏夹>`（别名 `ls o`） | 列出指定收藏夹（名称或 ID）中的游戏 |

分页参数也可写在关键字或收藏夹名称之后，例如 `vnweb list search 白色相簿 2 20`。

## 数据目录与便携模式

默认数据目录为 `%APPDATA%\vnweb`。如需便携运行，在程序目录创建 `portable` 文件，数据将写入程序目录下的 `user-data`。完整的路径解析规则与目录结构见[数据存放位置](../../about)。

## 环境变量

| 变量 | 作用 |
| --- | --- |
| `VNWEB_DATA_DIR` | 指定数据目录 |
| `VNWEB_APP_DIR` | 指定内置服务（`standalone`）目录 |
| `VNWEB_NODE_PATH` | 指定运行内置服务所用的 `node` 可执行文件 |
| `VNWEB_PORT` / `PORT` | 覆盖监听端口，`VNWEB_PORT` 优先 |
| `VNWEB_DB_URL` | 覆盖数据库连接字符串 |

## 换电脑

1. 在旧电脑按[备份与恢复](../feats/save-backup)导出资料库 ZIP。
2. 在新电脑安装 vnweb，并在「设置 → 备份 → 本地备份」点击「导入自」恢复。
3. 恢复后重启 vnweb。
4. 复制游戏文件到新电脑；若盘符或目录变化，打开各游戏的「设置」重新选择可执行文件与存档目录。
