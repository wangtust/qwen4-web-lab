# 图像素材来源与版权记录

本站图片均取自 **维基共享资源（Wikimedia Commons）**，仅用于历史教学与学习目的。
所有文件经等比缩放（≤1600px）、去元数据、质量 82 压缩后存放于 `assets/images/`（早期用 ImageMagick，第三轮起用 PIL）。
**第四轮批量复检**：逐图以 PIL q82 重编码比对，确认第 1 轮 ImageMagick 管线产物本已≈q82（重编码收益仅编钟一幅，506KB→448KB）；
另将 `changping-map.png` 转为 jpg（493KB→69KB，详见下）。**WebP 化经实测否决**：全站 12 幅 jpg 转 WebP q82 合计仅省 15%，
且明刀、编钟两幅反而增大（高细节摄影 WebP 有损编码不占优）；叠加「保留 jpg 回退」须双倍文件数，得不偿失——维持 jpg 单格式。
下载脚本见 `scripts/download_assets.py`（可复现），检索记录见 `docs/commons_search*.json`、`docs/commons_cats.json`。

| 本地文件 | 原始文件名 | 作者 | 许可 | 来源页面 |
|---|---|---|---|---|
| `shangyang-fangsheng.jpg` | 商鞅方升258.jpg | 向史公哲曰 | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:商鞅方升258.jpg |
| `lacquer-coffin.jpg` | Warring States Lacquered Coffin, Chu State (10162728495).jpg | Gary Todd（新郑拍摄） | CC0 公有领域奉献 | https://commons.wikimedia.org/wiki/File:Warring_States_Lacquered_Coffin,_Chu_State_(10162728495).jpg |
| `confucius.jpg` | Confucius Portrait, Kongzi (Confucius) Family Mansion, Qufu (13044335945).jpg | Gary Todd（曲阜孔府藏像） | CC0 公有领域奉献 | https://commons.wikimedia.org/wiki/File:Confucius_Portrait,_Kongzi_(Confucius)_Family_Mansion,_Qufu_(13044335945).jpg |
| `yibi-coins.jpg` | 015 Warring States Yibi (Ant Nose) Coins, Schjoth p. 96, 15-17.jpg | Gary Lee Todd, Ph.D. | CC0 公有领域奉献 | https://commons.wikimedia.org/wiki/File:015_Warring_States_Yibi_(Ant_Nose)_Coins,_Schjoth_p._96,_15-17.jpg |
| `ming-dao.jpg` | 011 Ming Dao Knife Coin, Yan State, Warring States.jpg | Gary Lee Todd, Ph.D. | CC0 公有领域奉献 | https://commons.wikimedia.org/wiki/File:011_Ming_Dao_Knife_Coin,_Yan_State,_Warring_States.jpg |
| `round-coin.jpg` | Chinese Money 7 - Warring States Round Coin.jpg | Gary Todd | CC0 公有领域奉献 | https://commons.wikimedia.org/wiki/File:Chinese_Money_7_-_Warring_States_Round_Coin.jpg |
| `banliang.jpg` | Chinese Money 8 - Ban Liang Coin.jpg | Gary Todd | CC0 公有领域奉献 | https://commons.wikimedia.org/wiki/File:Chinese_Money_8_-_Ban_Liang_Coin.jpg |
| `goujian-sword.jpg` | 20230208 Bronze sword used by King Goujian of Yue 01.jpg | Windmemories | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:20230208_Bronze_sword_used_by_King_Goujian_of_Yue_01.jpg |
| `shuihudi-slips.jpg` | Bamboo Slips of Qin Dynasty Unearthed from Shuihudi 2013-01.JPG | 猫猫的日记本 | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Bamboo_Slips_of_Qin_Dynasty_Unearthed_from_Shuihudi_2013-01.JPG |
| `bianzhong.jpg` | 20230208 Chime bells of Marquis Yi of Zeng.jpg | Windmemories | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:20230208_Chime_bells_of_Marquis_Yi_of_Zeng.jpg |
| `zun-pan.jpg` | 曾侯乙青铜尊盘，2015-04-06 09.jpg | Siyuwj | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:曾侯乙青铜尊盘，2015-04-06_09.jpg |
| `changping-map.jpg` | Battle of Changping.png | SY | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Battle_of_Changping.png |
| `ying-yuan.jpg` | YIng Yuan Gold at Nanjing Museum.jpg | SSYoung | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:YIng_Yuan_Gold_at_Nanjing_Museum.jpg |

## 说明与限制

- **CC0**：作者放弃全部权利，可自由使用、修改，无需署名（本站仍予署名）。
- **CC BY-SA 4.0 / 3.0**：须署名、以相同方式共享。本站在图注与本页保留作者与许可信息，符合署名要求；
  若复用本站图片衍生作品，请遵循相同许可。
- `changping-map.jpg`（原 `changping-map.png`，第四轮转格式）为英文标注的**示意性**战场图（非考古复原图），站内使用时附中文图注说明其性质。
  原 PNG 为全不透明 RGBA（831×545，约 2.2 万色），第四轮经 PIL 转为 JPEG（质量 82、去元数据），493KB→69KB，目视无损；Commons 源文件仍为 PNG。
- 曾侯乙编钟图已补录（初次下载因源站限流延迟，经重试成功）。
- `ying-yuan.jpg`（楚金币郢爰，第二轮补录）：经 Commons `Special:FilePath`（width=1200 服务端缩放）下载；
  **第三轮已用 PIL 本地压缩**（1280→1200px、质量 82、去元数据，656KB→472KB），图注已署名作者（SSYoung）与许可（CC BY-SA 4.0）。
- `zun-pan.jpg`（曾侯乙青铜尊盘，第三轮补录）：取自 Commons「Category:Bronze zun and pan of Marquis Yi of Zeng」
  （对应 Wikidata Q17062847，湖北省博物馆藏、2002 年首批禁止出国展览文物）之 2015-04-06 系列第 09 幅；
  以 PIL 等比缩至 1600px、质量 82、去元数据（2.7MB→196KB）。同分类另有 01—10 幅可选。
- 三件文物图检索（第二轮从缺，第三轮再检）：
  - **曾侯乙尊盘**：已在 Commons 找到开放许可图（上行），本轮补录；
  - **秦公镈**（1978 宝鸡太公庙出土，宝鸡青铜器博物院藏）：Commons 仅有秦公簋、鼎等（Gary Todd 摄，CC0），未见镈；
    且本站正文未讨论秦公镈（仅及「秦公大墓」），依「宁缺毋滥」维持从缺；
  - **中山王厝器**（平山中山王墓，河北省博物馆藏）：找到候选——Baomi 摄铁足铜鼎本器（CC BY-SA 4.0，明确认定，仅 672×504）、
    Cangminzho 摄铁足铜鼎（CC BY-SA 4.0，明确认定，然为**复制品**）、Gary Todd 摄中山展厅鼎（CC0，高清，仅分类归属、无明确文字认定）；
    三者不能同时满足「明确认定＋足够分辨率」，本轮维持从缺，留待后续轮次复核。
- 勾践剑、曾侯乙编钟等文物原件藏于博物馆（湖北省博物馆等），图片仅为文物摄影，不构成对文物本身的权利主张。
