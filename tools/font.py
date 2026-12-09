# 使っている文字だけの筆文字フォントを作る（元は npm の @fontsource/yuji-boku）: python3 tools/font.py <元のwoff2(japanese)>
# 数字は「1」が「7」に見えるので入れない
import sys,glob,subprocess
t=''.join(open(f,encoding='utf8').read() for f in glob.glob('js/*.js')+['index.html'])
t+=''.join(chr(c) for c in list(range(0x20,0x7f))+list(range(0x3041,0x30ff)))+'　、。！？「」（）・ー〜：−＋％'
open('/tmp/chars.txt','w',encoding='utf8').write(''.join(sorted(set(t))))
for src,out in ((sys.argv[1],'fonts/yuji.woff2'),):
    subprocess.check_call(['pyftsubset',src,'--text-file=/tmp/chars.txt','--flavor=woff2','--layout-features=*','--output-file='+out])
from fontTools.ttLib import TTFont
a=set(TTFont('fonts/yuji.woff2').getBestCmap())
print('足りない文字:',''.join(c for c in sorted(set(t)) if ord(c)not in a and ord(c)>32))
