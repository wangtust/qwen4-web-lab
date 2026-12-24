import io

p = 'pages/timeline.html'
s = io.open(p, encoding='utf-8').read()
s = s.replace('或应与夏王族蛇形龙崇拜相关（推断）。二里头文化遗址分布图亦在此期完成系统编制。',
              '或应与夏王族蛇形龙崇拜相关（推断）。')
s = s.replace('<p class="tl-body">》</p>',
              '<p class="tl-body">昭王亲征南方，兵败不返（一说覆师于水）；周师在江汉受挫，南向经略暂时中断，周室南疆由此内缩。</p>')
io.open(p, 'w', encoding='utf-8').write(s)
print('ok')
