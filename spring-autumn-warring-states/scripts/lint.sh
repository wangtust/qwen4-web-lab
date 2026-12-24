#!/bin/sh
# 检查生成噪声模式
grep -rnE "——不：|？——|\beas\b|\bjar\b|latter| UX\?|在这 year" --include="*.html" --include="*.js" --include="*.css" . | grep -v node_modules | cut -c1-160
