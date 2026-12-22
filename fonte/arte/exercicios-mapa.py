# nome no app -> (id na RepDB, observação mostrada ao aluno ou '')
N={}
def m(t):
    for l in t.strip().split('\n'):
        p=[x.strip() for x in l.split('|')]; N[p[0]]=(p[1],p[2] if len(p)>2 else '')
m('''Supino Reto com Barra|bench-press
Supino Inclinado com Barra|incline-bench-press
Supino na Máquina (Hammer)|chest-press-machine
Crucifixo no Voador (Peck Deck)|pec-deck
Crossover no Cabo (alto)|cable-fly
Supino Reto com Halteres|db-bench-press
Supino Inclinado com Halteres|incline-db-press
Crucifixo com Halteres|db-fly
Flexão de Braço|push-up
Flexão Inclinada (pés elevados)|decline-push-up
Flexão com Mãos Elevadas|incline-push-ups
Flexão Diamante|diamond-push-ups
Flexão Arqueiro|archer-push-ups
Puxada Frontal no Pulley|lat-pulldown
Puxada com Triângulo|v-bar-lat-pulldown
Remada Baixa no Cabo|seated-cable-row
Remada Cavalinho (T-Bar)|t-bar-row
Remada na Máquina (Hammer)|chest-supported-machine-row
Puxada Aberta (Pulldown)|lat-pulldown
Barra Fixa Pegada Neutra|neutral-grip-pull-ups
Pullover na Polia|straight-arm-pulldown
Levantamento Terra|deadlift
Remada Curvada com Barra|barbell-row
Remada Unilateral com Haltere|single-arm-db-row
Barra Fixa|pull-up
Remada Invertida (mesa/barra baixa)|inverted-row
Superman|superman
Desenvolvimento com Barra|ohp
Desenvolvimento na Máquina|machine-shoulder-press
Elevação Lateral na Polia|cable-lateral-raise
Elevação Lateral na Máquina|plate-loaded-lateral-raise
Face Pull no Cabo|face-pull
Desenvolvimento com Halteres|seated-db-press
Desenvolvimento Arnold|arnold-press
Elevação Lateral com Halteres|lateral-raise
Elevação Posterior Curvado|dumbbell-reverse-fly
Pike Push-up|pike-push-ups
Rosca Direta com Barra|barbell-curl
Rosca Scott no Banco|preacher-curl
Rosca no Cabo|cable-curl
Rosca Scott na Máquina|machine-preacher-curl
Rosca Spider (banco inclinado)|spider-curl
Rosca Alternada com Halteres|bicep-curl|Alterne: um braço de cada vez.
Rosca Martelo com Halteres|hammer-curl
Rosca Concentrada|concentration-curl
Chin-up (barra pegada supinada)|chin-ups|Palmas das mãos viradas para você.
Tríceps na Polia com Barra|v-bar-tricep-pushdown|A imagem mostra a barra em V. Com a barra reta o movimento é o mesmo.
Tríceps Corda no Cabo|tricep-pushdown
Tríceps Testa (barra EZ)|ez-bar-lying-tricep-extension
Tríceps na Máquina (Mergulho)|seated-dip-machine
Supino Pegada Fechada|close-grip-bench-press
Extensão de Tríceps Acima da Cabeça (polia)|cable-overhead-tricep-extension
Tríceps Francês com Halteres|seated-dumbbell-tricep-extension
Tríceps Coice com Haltere|tricep-kickback
Mergulho no Banco|bench-dips
Mergulho nas Paralelas|dips
Agachamento Livre com Barra|squat
Agachamento no Smith|smith-machine-squat
Leg Press 45°|leg-press
Hack Machine|hack-squat
Cadeira Extensora|leg-extension
Mesa Flexora|leg-curl
Cadeira Adutora|hip-adduction
Cadeira Abdutora|hip-abduction
Cadeira Flexora Sentada|seated-leg-curl
Agachamento Búlgaro no Smith|smith-machine-bulgarian-split
Nordic Curl|nordic-hamstring-curl
Agachamento Búlgaro|bulgarian-split-squat|Com ou sem halteres.
Afundo com Halteres|db-lunge
Stiff com Halteres|dumbbell-romanian-deadlift
Agachamento Goblet|db-goblet-squat
Agachamento Livre (peso corporal)|bodyweight-squat
Afundo Alternado|lunge
Agachamento Sumô|db-sumo-squat|Com ou sem peso nas mãos.
Step-up no Banco|step-ups
Stiff Unilateral (peso corporal)|single-leg-rdl-hold|Posição de baixo. Depois volte a ficar em pé.
Cadeira contra parede (isométrico)|wall-sit
Agachamento Jump|jump-squat
Elevação Pélvica (Hip Thrust)|hip-thrust
Coice na Polia (Glúteo no Cabo)|cable-kickback
Ponte de Glúteo|glute-bridge
Ponte com uma perna|single-leg-glute-bridge
Coice de Cachorro (4 apoios)|glute-kickback
Concha (Clam Shell)|clamshells
Abdução lateral de perna|side-lying-hip-abduction
Panturrilha em Pé na Máquina|machine-calf-raise
Panturrilha Sentada|seated-calf-raise
Panturrilha Donkey|donkey-calf-raise|Versão com as mãos no chão. Com apoio ou máquina o movimento é o mesmo.
Panturrilha em pé (peso corporal)|bodyweight-calf-raise
Panturrilha unilateral em degrau|single-leg-calf-raise|No degrau, o calcanhar desce abaixo do apoio.
Encolhimento com Barra|shrug
Encolhimento com Halteres|db-shrug
Prancha (Plank)|plank
Prancha Lateral|side-plank
Abdominal Crunch|crunches
Abdominal Bicicleta|bicycle-crunch
Elevação de Pernas|lying-leg-raise
Russian Twist|russian-twist
Dead Bug|dead-bug
Pallof Press (anti-rotação)|cable-pallof-press
Hollow Hold|hollow-body-hold
Farmer Walk (caminhada carregada)|dumbbell-farmers-walk
Mountain Climber|mountain-climbers
Flexão na parede|wall-push-ups
Flexão com joelhos|knee-push-ups
Flexão fechada|close-grip-push-ups
Dips nas argolas|ring-dips
Pendurar na barra|dead-hang
Retração escapular na barra|scapular-pull-ups
Barra negativa|negative-pull-ups
Barra com elástico|band-assisted-pull-ups
Barra arqueiro|archer-pull-ups
Remada com elástico|banded-standing-row
Afundo estático|split-squat
Agachamento unilateral no banco|single-leg-box-squat
Pistol squat|pistol-squat
Shrimp squat|shrimp-squat
Elevação pélvica unilateral com ombros no banco|single-leg-hip-thrust
Dragon flag|dragon-flag
Hanging knee raises|hanging-knee-raise
Hanging leg raises|hanging-leg-raise:start+hanging-l-sit:main
Toes to bar|hanging-pike
L-sit|l-sit
Handstand livre|handstand-hold
Muscle-up|muscle-ups
Front lever|front-lever
Back lever|back-lever
Planche lean|planche-lean-floor
Human flag|human-flag
Remada Articulada Sentada|chest-supported-machine-row
Elevação Lateral com Garrafas|lateral-raise|Use as garrafas no lugar dos halteres.
Elevação Frontal com Garrafas|dumbbell-front-raise|Use as garrafas no lugar dos halteres.
Rosca Martelo com Garrafas|hammer-curl|Use as garrafas no lugar dos halteres.
Tríceps Testa com Garrafa|db-skull-crusher|Use a garrafa no lugar dos halteres. Pode ser deitado no chão.
Flexão Fechada (diamante)|diamond-push-ups
Agachamento Sumô com Pausa|db-sumo-squat|Com ou sem peso. Pare embaixo antes de subir.
Cadeira Abdutora (foco glúteo)|hip-abduction
Flexão inclinada|incline-push-ups
Flexão tradicional|push-up
Flexão declinada|decline-push-up
Dips negativo nas paralelas|dips|Só a descida, bem lenta. Suba com a ajuda dos pés.
Dips nas paralelas|dips
Handstand push-up livre|handstand-push-ups|A imagem usa barras de apoio. No chão o movimento é o mesmo.
Barra fixa pronada|pull-up
Chin-up (pegada supinada)|chin-ups|Palmas das mãos viradas para você.
Australian pull-up (remada invertida)|inverted-row
Agachamento livre|bodyweight-squat
Agachamento pausado|bodyweight-squat|Pare embaixo antes de subir.
Agachamento com salto|jump-squat
Avanço alternado|lunge
Bulgarian split squat|bulgarian-split-squat|Com ou sem halteres.
Ponte de glúteos|glute-bridge
Elevação pélvica unilateral|single-leg-glute-bridge
Nordic curl negativo|nordic-hamstring-curl|Só a descida, bem lenta. Volte com a ajuda das mãos.
Elevação de panturrilha|bodyweight-calf-raise
Elevação de panturrilha unilateral|single-leg-calf-raise
Panturrilha unilateral no degrau com pausa|single-leg-calf-raise|No degrau, o calcanhar desce abaixo do apoio.
Prancha|plank
Hollow body hold|hollow-body-hold
Dragon flag negativo|dragon-flag:peak+dragon-flag:start|Só a descida, bem lenta.
Arch hold (superman)|superman:peak
Elevação de pernas deitado|lying-leg-raise
''')
