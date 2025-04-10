const fs=require("fs");const content=fs.readFileSync("js/game.js","utf8");const lines=content.split("
");lines.splice(209,0,"                // 将果实添加到背包");lines.splice(210,0,"                this.inventory.addItem(\"果实\", 1, tile.crop.quality);");lines[210]="                this.showMessage(`收获成功！获得${result.score}积分和${tile.crop.quality}级果实！`, \"success\");";lines.splice(214,0,"                this.updateBackpackButton();");fs.writeFileSync("js/game.js",lines.join("
"));console.log("文件编辑完成");
