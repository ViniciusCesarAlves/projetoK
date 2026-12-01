export type SealPalette = 'crimson' | 'gold' | 'royal' | 'emerald' | 'rose' | 'sapphire';

export interface LetterItem {
  id: string;
  senderName: string;
  senderRole?: string;
  greeting?: string;
  message: string;
  closing?: string;
  sealPalette?: SealPalette;
  dateLabel?: string;
}

/**
 * CONFIGURAÇÃO GERAL DO PROJETO
 */
export const PROJECT_CONFIG = {
  recipientName: 'Kayo',
  monogram: 'K',
  headerBadge: 'SQUAD NINJA • PROJETO K',
  title: 'Cartas que viajaram até você',
  subtitle:
    'Arraste pelo espaço para explorar e clique em qualquer envelope flutuante para quebrar o lacre.',
};

/**
 * CARTAS REAIS DA SQUAD NINJA PARA O KAYO
 */
export const LETTERS: LetterItem[] = [
  {
    id: 'carta-gus',
    senderName: 'Gus',
    senderRole: 'Squad Ninja',
    message:
      'Falaaa, Kayo! Passando aqui pra agradecer tudo o que você tem feito por nós, nos ensinando e ajudando em cada bucha. Te desejo uma vida Cristal de tão clara e leve, e Ourofino de tão valiosa, porque gente como você vale ouro e ainda vem com acabamento fino. Feliz aniversário, sensei da squad ninja!',
    sealPalette: 'gold',
    dateLabel: 'Carta I',
  },
  {
    id: 'carta-matheus',
    senderName: 'Matheus',
    senderRole: 'Squad Ninja',
    message:
      'Ao príncipe da Blue3 e líder mais legal e incrível que a gente poderia ter, gostaria de dizer à você, Kayo, muito obrigado por ser essa liderança maravilhosa e a pessoa mais atenciosa com a gente!\nQue você tenha um ano repleto de vitórias e conquistas e que a felicidade cubra você e sua casa!\nFeliz aniversário, amigo!',
    sealPalette: 'royal',
    dateLabel: 'Carta II',
  },
  {
    id: 'carta-dani',
    senderName: 'Dani',
    senderRole: 'Squad Ninja',
    message:
      'Cara, você é 10 demais, um ótimo gestor e no pouco tempo que trabalhamos juntos, me ensinou muita coisa, principalmente sobre respeito aos seus liderados e ser equipe. Que nesse próximo ano você consiga conquistar seu carro elétrico e muitas horas de sono kk',
    sealPalette: 'emerald',
    dateLabel: 'Carta III',
  },
  {
    id: 'carta-joao-victor',
    senderName: 'João Victor',
    senderRole: 'Squad Ninja',
    message:
      'Kayo, muitas felicidades pra ti, não poderia pedir um líder melhor que você. Muito Obrigado por sempre nos ajudar (e salvar).\nFeliz aniversário e muito sucesso para o mais maior mossoroense do Brasil',
    sealPalette: 'sapphire',
    dateLabel: 'Carta IV',
  },
  {
    id: 'carta-abne',
    senderName: 'Abne',
    senderRole: 'Squad Ninja',
    message:
      'Oooi Kayo!\n\nQue a Squad Ninja é a melhor que existe na SplitC já é conhecido por todo mundo, que você também é o melhor líder e a melhor pessoa também. Mas queria que você soubesse o quão querido é por nós. Já que quase todos os Bom dia são respondidos com um "já estou cansado", espero que o presente te ajude a estar menos cansado rsrsrs\nObrigada por todos os ensinamentos e pelas buchas tankadas!\nFeliz aniversário meu querido 🧡 🥳',
    sealPalette: 'rose',
    dateLabel: 'Carta V',
  },
  {
    id: 'carta-jorge',
    senderName: 'Jorge',
    senderRole: 'Squad Ninja',
    message:
      'Fala, Kayo! Queria agradecer por toda a parceria de sempre. Você tem um talento raro de unir inteligência, agilidade para ajudar todo mundo e um senso de humor que salva qualquer dia corrido. O time funciona muito melhor com você puxando a fila daí de Mossoró. Obrigado por ser esse líder tão parceiro!',
    sealPalette: 'crimson',
    dateLabel: 'Carta VI',
  },
  {
    id: 'carta-crud',
    senderName: 'Crud',
    senderRole: 'Squad Ninja',
    message:
      'E Ai poderoso chefinho, tudo bem? Te pegamos de surpresa né kkkkkk.\nMuito obrigado pela sua liderança carismática, os papos motivacionais, as referências da cultura pop e o mal humor (bem humorado) que você tem! Nós da Squad Ninjas temos a sorte de ter um super chefe que você é. Mais uma vez, muito obrigado pelo carinho e dedicação que você tem conosco. Um abração do seu colega de quarto 🧡',
    sealPalette: 'gold',
    dateLabel: 'Carta VII',
  },
  {
    id: 'carta-alba',
    senderName: 'Alba',
    senderRole: 'Squad Ninja',
    message:
      'falaaaaa, tudo bom?\nantes de tudo, acho que todos queríamos agradecer pelos presentes e por ser um tech lead BRABO!\nconhecendo você pessoalmente só gostei mais ainda, e saiba que tenho muito respeito e consideração por você e tudo que você sabe! muito obrigado, Vara!\n\nsacanagem, te amo Kayaporu! 🧡\nesperamos que você goste do presentinho 🎁',
    sealPalette: 'crimson',
    dateLabel: 'Carta VIII',
  },
  {
    id: 'carta-vini-cesar',
    senderName: 'Vini César',
    senderRole: 'Squad Ninja',
    message:
      'Habla conosotros, Kayo\nMuito obrigado por ser o líder que você é e viver salvando a gente de um monte de b.os\nSaber que você existe num mundo com Tracbel, Zamp, Fini, Suplere e Schulze me faz acreditar que a humanidade é boa e a Ninja é a melhor.\nSaiba que gosto quase o mesmo tanto de você quato gosto do UberLÂNDIA Esporte Clube (quase tanto, porque pera lá também, paizão)\n\nObrigado, meu tech lead 🧡',
    sealPalette: 'royal',
    dateLabel: 'Carta IX',
  },
  {
    id: 'carta-melzinha',
    senderName: 'Melzinha sua BP favorita',
    message:
      'Kayo, você é uma das pessoas mais engraçadas e queridas q eu já conheci! Obrigada pela parceria esse ano, é um prazer trabalhar com gente tão inteligente quanto vc 🧡',
    sealPalette: 'rose',
    dateLabel: 'Carta X',
  },
  {
    id: 'carta-pedro-lana',
    senderName: 'Pedro Lana',
    senderRole: 'Squad Ninja',
    message:
      'Fala, chefin! Feliz aniversário, mano!\n\nSó pra te dizer que tu é o cara! Liderar a Squad Ninja não é fácil, e tu manda muito. Melhor ainda foi te conhecer pessoalmente e ver que você é tudo isso mesmo!\n\nMuita saúde e felicidades pra ti, mano!',
    sealPalette: 'emerald',
    dateLabel: 'Carta XI',
  },
];

/**
 * GRANDE CARTA FINAL DA SQUAD COMPLETA
 * Desbloqueada automaticamente assim que todas as cartas individuais forem abertas!
 */
export const GRAND_FINALE_LETTER: LetterItem = {
  id: 'carta-final-squad-ninja',
  senderName: 'Squad Ninja Completa',
  senderRole: 'Carta Final Especial',
  greeting: 'Feliz aniversário, Kayaporu! 🥷🧡',
  message:
    'Herói de verdade não usa capa: atende a Blue3 e lidera a Squad Ninja.\n\nO melhor líder de todos cobra o controle de esforço antes do "oi turubom", mas também manda a gente parar de ficar em call depois do horário por causa de UM (1) cliente. Pergunta estamos com muitas calls, ajuda a dividir elas e sempre lembra que a gente tem que mostrar pro mundo o que faz.\n\nTem O melhor humor estilo The Office, usa "hein" no final de cada frase e mesmo sem gostar de álcool ainda bebe com o time na Confra. Sendo assim, o ronco a gente perdoa.\n\nQue seu novo ano tenha muita saúde, conquistas, viagens leves e um ovo pochet perfeito todo dia. Hoje, ao invés de "10 min off" queremos te dar 1h de descanso com direito a massagem. Parabéns pelo seu dia!! 🧡',
  closing: 'Com carinho, da sua squad:',
  sealPalette: 'gold',
  dateLabel: 'GRANDE FINAL • SQUAD NINJA',
};

export const GRAND_FINALE_SIGNATURES =
  'Abne, Dani, Gustavo, João Victor, Jorge, Lucas, Matheus, Pedro, Vinicius Alba e Vinícius César';

