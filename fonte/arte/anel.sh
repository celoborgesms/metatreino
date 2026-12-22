cd /home/claude/work/mt; gcc -O3 -march=native -ffast-math -fopenmp fonte/arte/anel.c -lm -o /tmp/anel; mkdir -p /tmp/an; /tmp/anel 640 260 24 0 /tmp/an/still.rgba
for i in $(seq 0 47); do /tmp/anel 340 110 $(python3 -c "print(-40+80*$i/47)") 0 /tmp/an/$i.rgba; done
python3 - <<'P'
from PIL import Image
D='/home/claude/work/mt/medalhas/'
Image.frombytes('RGBA',(640,640),open('/tmp/an/still.rgba','rb').read()).save(D+'pedido.webp',quality=90,method=6)
O=Image.new('RGBA',(340*8,340*6))
for i in range(48):O.paste(Image.frombytes('RGBA',(340,340),open(f'/tmp/an/{i}.rgba','rb').read()),((i%8)*340,(i//8)*340))
O.save(D+'pedido-giro.webp',quality=82,method=6);print('PRONTO')
P
