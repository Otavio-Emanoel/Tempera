import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

interface NanoAvatarConfig {
  id: string;
  name: string;
  tagline: string;
  bgColor: string;
  svgContent: string;
}

const AVATARS: NanoAvatarConfig[] = [
  // 1. CLÁSSICO
  {
    id: 'nano-classic',
    name: 'Nano Clássico',
    tagline: 'O mestre-cuca original do Tempera',
    bgColor: '#FFF3D6',
    svgContent: `
      <!-- Chapéu de Chef Base -->
      <g>
        <!-- Puffs do Chapéu -->
        <circle cx="185" cy="130" r="54" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <circle cx="327" cy="130" r="54" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <circle cx="256" cy="105" r="68" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <!-- Dobras do chapéu -->
        <path d="M 230 115 Q 256 130 282 115" stroke="#0C0A09" stroke-width="6" stroke-linecap="round" fill="none"/>
        <path d="M 180 150 Q 195 130 205 155" stroke="#0C0A09" stroke-width="6" stroke-linecap="round" fill="none"/>
        <path d="M 332 150 Q 317 130 307 155" stroke="#0C0A09" stroke-width="6" stroke-linecap="round" fill="none"/>
        <!-- Faixa do Chapéu -->
        <rect x="166" y="166" width="180" height="46" rx="12" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <!-- Estrela de Chef na faixa -->
        <polygon points="256,174 266,189 256,204 246,189" fill="#FED74C" stroke="#0C0A09" stroke-width="4"/>
        <circle cx="256" cy="189" r="3" fill="#F57820"/>
      </g>

      <!-- Corpo / Cabeça Amarela -->
      <ellipse cx="256" cy="315" rx="145" ry="128" fill="#FED74C" stroke="#0C0A09" stroke-width="9"/>

      <!-- Bochechas Rosadas -->
      <ellipse cx="170" cy="345" rx="24" ry="14" fill="#F57820" opacity="0.45"/>
      <ellipse cx="342" cy="345" rx="24" ry="14" fill="#F57820" opacity="0.45"/>

      <!-- Sobrancelhas Amigáveis -->
      <path d="M 188 266 Q 208 258 226 266" stroke="#0C0A09" stroke-width="6" stroke-linecap="round" fill="none"/>
      <path d="M 286 266 Q 304 258 324 266" stroke="#0C0A09" stroke-width="6" stroke-linecap="round" fill="none"/>

      <!-- Olhos com Brilho Duplo -->
      <g>
        <ellipse cx="206" cy="298" rx="19" ry="24" fill="#0C0A09"/>
        <circle cx="212" cy="288" r="8" fill="#FFFFFF"/>
        <circle cx="202" cy="308" r="3.5" fill="#FFFFFF"/>
      </g>
      <g>
        <ellipse cx="306" cy="298" rx="19" ry="24" fill="#0C0A09"/>
        <circle cx="312" cy="288" r="8" fill="#FFFFFF"/>
        <circle cx="302" cy="308" r="3.5" fill="#FFFFFF"/>
      </g>

      <!-- Bico em Losango -->
      <polygon points="256,310 278,334 256,358 234,334" fill="#F57820" stroke="#0C0A09" stroke-width="7"/>
    `,
  },

  // 2. CONFEITEIRO / PÂTISSIER
  {
    id: 'nano-patissier',
    name: 'Nano Pâtissier',
    tagline: 'Mestre dos doces e sobremesas',
    bgColor: '#FCE7F3',
    svgContent: `
      <!-- Chapéu com Calda Doce e Granulados -->
      <g>
        <circle cx="185" cy="130" r="54" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <circle cx="327" cy="130" r="54" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <circle cx="256" cy="105" r="68" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <!-- Cobertura rosa escorrendo no topo do chapéu -->
        <path d="M 195 95 Q 220 75 256 75 Q 292 75 317 95 Q 310 120 295 110 Q 280 125 265 115 Q 250 130 235 115 Q 220 125 205 110 Z" fill="#F472B6" stroke="#0C0A09" stroke-width="6"/>
        <!-- Granulados coloridos -->
        <rect x="220" y="85" width="8" height="4" rx="2" fill="#FED74C" stroke="#0C0A09" stroke-width="2" transform="rotate(25 220 85)"/>
        <rect x="260" y="82" width="8" height="4" rx="2" fill="#38BDF8" stroke="#0C0A09" stroke-width="2" transform="rotate(-30 260 82)"/>
        <rect x="285" y="96" width="8" height="4" rx="2" fill="#4ADE80" stroke="#0C0A09" stroke-width="2" transform="rotate(15 285 96)"/>
        <rect x="238" y="105" width="8" height="4" rx="2" fill="#FFFFFF" stroke="#0C0A09" stroke-width="2" transform="rotate(-10 238 105)"/>

        <!-- Faixa do Chapéu Rosa Doce -->
        <rect x="166" y="166" width="180" height="46" rx="12" fill="#FDF2F8" stroke="#0C0A09" stroke-width="8"/>
        <circle cx="256" cy="189" r="10" fill="#EC4899" stroke="#0C0A09" stroke-width="3"/>
        <circle cx="256" cy="189" r="4" fill="#FFFFFF"/>
      </g>

      <!-- Corpo -->
      <ellipse cx="256" cy="315" rx="145" ry="128" fill="#FED74C" stroke="#0C0A09" stroke-width="9"/>

      <!-- Bochechas Extra Fofas -->
      <ellipse cx="170" cy="345" rx="26" ry="16" fill="#FB7185" opacity="0.55"/>
      <ellipse cx="342" cy="345" rx="26" ry="16" fill="#FB7185" opacity="0.55"/>

      <!-- Olhinhos Felizes Curvados (^ ^) -->
      <path d="M 188 300 Q 206 280 224 300" stroke="#0C0A09" stroke-width="8" stroke-linecap="round" fill="none"/>
      <path d="M 288 300 Q 306 280 324 300" stroke="#0C0A09" stroke-width="8" stroke-linecap="round" fill="none"/>

      <!-- Bico com Boquinha Doce -->
      <polygon points="256,312 278,334 256,356 234,334" fill="#F57820" stroke="#0C0A09" stroke-width="7"/>
    `,
  },

  // 3. 5 ESTRELAS / GOURMET
  {
    id: 'nano-star',
    name: 'Nano 5 Estrelas',
    tagline: 'A excelência da alta gastronomia',
    bgColor: '#FEF9C3',
    svgContent: `
      <!-- Brilhos Estelares de Fundo -->
      <g>
        <polygon points="120,100 126,115 141,121 126,127 120,142 114,127 99,121 114,115" fill="#F59E0B" stroke="#0C0A09" stroke-width="3"/>
        <polygon points="385,85 390,98 403,103 390,108 385,121 380,108 367,103 380,98" fill="#F59E0B" stroke="#0C0A09" stroke-width="3"/>
      </g>

      <!-- Chapéu com Borda Dourada -->
      <g>
        <circle cx="185" cy="130" r="54" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <circle cx="327" cy="130" r="54" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <circle cx="256" cy="105" r="68" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <rect x="166" y="166" width="180" height="46" rx="12" fill="#FEF08A" stroke="#0C0A09" stroke-width="8"/>
        <!-- 3 Estrelas na Faixa -->
        <polygon points="230,183 234,190 242,191 236,196 238,203 230,198 222,203 224,196 218,191 226,190" fill="#F59E0B" stroke="#0C0A09" stroke-width="2"/>
        <polygon points="256,180 260,187 268,188 262,193 264,200 256,195 248,200 250,193 244,188 252,187" fill="#F59E0B" stroke="#0C0A09" stroke-width="2"/>
        <polygon points="282,183 286,190 294,191 288,196 290,203 282,198 274,203 276,196 270,191 278,190" fill="#F59E0B" stroke="#0C0A09" stroke-width="2"/>
      </g>

      <!-- Corpo -->
      <ellipse cx="256" cy="315" rx="145" ry="128" fill="#FED74C" stroke="#0C0A09" stroke-width="9"/>

      <!-- Bochechas Douradas/Pêssego -->
      <ellipse cx="170" cy="345" rx="24" ry="14" fill="#F57820" opacity="0.45"/>
      <ellipse cx="342" cy="345" rx="24" ry="14" fill="#F57820" opacity="0.45"/>

      <!-- Olhos Radiantes com Reflexo de Estrela -->
      <g>
        <ellipse cx="206" cy="298" rx="20" ry="25" fill="#0C0A09"/>
        <polygon points="212,285 214,291 220,292 215,296 217,302 212,298 207,302 209,296 204,292 210,291" fill="#FEF08A"/>
        <circle cx="201" cy="310" r="4" fill="#FFFFFF"/>
      </g>
      <g>
        <ellipse cx="306" cy="298" rx="20" ry="25" fill="#0C0A09"/>
        <polygon points="312,285 314,291 320,292 315,296 317,302 312,298 307,302 309,296 304,292 310,291" fill="#FEF08A"/>
        <circle cx="301" cy="310" r="4" fill="#FFFFFF"/>
      </g>

      <!-- Bico Elegante -->
      <polygon points="256,310 278,334 256,358 234,334" fill="#F57820" stroke="#0C0A09" stroke-width="7"/>

      <!-- Gravata Borboleta Preta Chique -->
      <g>
        <polygon points="220,380 256,395 220,410" fill="#0C0A09" stroke="#0C0A09" stroke-width="4"/>
        <polygon points="292,380 256,395 292,410" fill="#0C0A09" stroke="#0C0A09" stroke-width="4"/>
        <circle cx="256" cy="395" r="9" fill="#F59E0B" stroke="#0C0A09" stroke-width="3"/>
      </g>
    `,
  },

  // 4. CIENTISTA / CURIOSO
  {
    id: 'nano-curious',
    name: 'Nano Cientista',
    tagline: 'Gastronomia molecular e precisão',
    bgColor: '#E0E7FF',
    svgContent: `
      <!-- Chapéu Levemente Inclinado -->
      <g transform="rotate(-6 256 150)">
        <circle cx="185" cy="130" r="54" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <circle cx="327" cy="130" r="54" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <circle cx="256" cy="105" r="68" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <rect x="166" y="166" width="180" height="46" rx="12" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <polygon points="256,174 266,189 256,204 246,189" fill="#818CF8" stroke="#0C0A09" stroke-width="4"/>
      </g>

      <!-- Corpo -->
      <ellipse cx="256" cy="315" rx="145" ry="128" fill="#FED74C" stroke="#0C0A09" stroke-width="9"/>

      <!-- Bochechas -->
      <ellipse cx="170" cy="345" rx="22" ry="13" fill="#F57820" opacity="0.45"/>
      <ellipse cx="342" cy="345" rx="22" ry="13" fill="#F57820" opacity="0.45"/>

      <!-- Sobrancelhas Curiosas Assimétricas -->
      <path d="M 184 250 Q 206 238 228 252" stroke="#0C0A09" stroke-width="7" stroke-linecap="round" fill="none"/>
      <path d="M 284 258 Q 306 264 328 256" stroke="#0C0A09" stroke-width="7" stroke-linecap="round" fill="none"/>

      <!-- Olhos com Óculos Redondos Intelectuais -->
      <g>
        <!-- Lente Esquerda -->
        <circle cx="206" cy="298" r="32" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <ellipse cx="206" cy="298" rx="15" ry="19" fill="#0C0A09"/>
        <circle cx="210" cy="292" r="6" fill="#FFFFFF"/>
        <!-- Ponte dos Óculos -->
        <path d="M 238 296 Q 256 290 274 296" stroke="#0C0A09" stroke-width="8" stroke-linecap="round" fill="none"/>
        <!-- Lente Direita -->
        <circle cx="306" cy="298" r="32" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <ellipse cx="306" cy="298" rx="15" ry="19" fill="#0C0A09"/>
        <circle cx="310" cy="292" r="6" fill="#FFFFFF"/>
        <!-- Hastes dos Óculos -->
        <line x1="174" y1="298" x2="148" y2="295" stroke="#0C0A09" stroke-width="7" stroke-linecap="round"/>
        <line x1="338" y1="298" x2="364" y2="295" stroke="#0C0A09" stroke-width="7" stroke-linecap="round"/>
      </g>

      <!-- Bico -->
      <polygon points="256,316 276,338 256,360 236,338" fill="#F57820" stroke="#0C0A09" stroke-width="7"/>
    `,
  },

  // 5. APAIXONADO
  {
    id: 'nano-in-love',
    name: 'Nano Apaixonado',
    tagline: 'Receitas feitas com puro amor',
    bgColor: '#FFE4E6',
    svgContent: `
      <!-- Coraçõezinhos Flutuantes -->
      <g>
        <path d="M 125 110 C 125 95 145 95 145 115 C 145 130 125 145 125 145 C 125 145 105 130 105 115 C 105 95 125 95 125 110 Z" fill="#F43F5E" stroke="#0C0A09" stroke-width="3" transform="scale(0.8) translate(30 20)"/>
        <path d="M 370 95 C 370 82 388 82 388 100 C 388 112 370 125 370 125 C 370 125 352 112 352 100 C 352 82 370 82 370 95 Z" fill="#F43F5E" stroke="#0C0A09" stroke-width="3" transform="scale(0.9) translate(10 10)"/>
      </g>

      <!-- Chapéu com Detalhe Vermelho Coração -->
      <g>
        <circle cx="185" cy="130" r="54" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <circle cx="327" cy="130" r="54" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <circle cx="256" cy="105" r="68" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <rect x="166" y="166" width="180" height="46" rx="12" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <!-- Coração na Faixa -->
        <path d="M 256 182 C 256 174 266 174 266 186 C 266 195 256 204 256 204 C 256 204 246 195 246 186 C 246 174 256 174 256 182 Z" fill="#EF4444" stroke="#0C0A09" stroke-width="3"/>
      </g>

      <!-- Corpo -->
      <ellipse cx="256" cy="315" rx="145" ry="128" fill="#FED74C" stroke="#0C0A09" stroke-width="9"/>

      <!-- Bochechas Super Vermelhas -->
      <ellipse cx="170" cy="345" rx="27" ry="17" fill="#F43F5E" opacity="0.6"/>
      <ellipse cx="342" cy="345" rx="27" ry="17" fill="#F43F5E" opacity="0.6"/>

      <!-- Olhos de Coração Radiante -->
      <g transform="translate(0 -5)">
        <path d="M 206 295 C 206 275 230 275 230 300 C 230 320 206 338 206 338 C 206 338 182 320 182 300 C 182 275 206 275 206 295 Z" fill="#EF4444" stroke="#0C0A09" stroke-width="7"/>
        <circle cx="216" cy="292" r="5" fill="#FFFFFF"/>
      </g>
      <g transform="translate(0 -5)">
        <path d="M 306 295 C 306 275 330 275 330 300 C 330 320 306 338 306 338 C 306 338 282 320 282 300 C 282 275 306 275 306 295 Z" fill="#EF4444" stroke="#0C0A09" stroke-width="7"/>
        <circle cx="316" cy="292" r="5" fill="#FFFFFF"/>
      </g>

      <!-- Bico Alegre -->
      <polygon points="256,316 276,338 256,360 236,338" fill="#F57820" stroke="#0C0A09" stroke-width="7"/>
    `,
  },

  // 6. PICANTE / FOGO
  {
    id: 'nano-spicy',
    name: 'Nano Pimentinha',
    tagline: 'Para quem adora temperos ardentes',
    bgColor: '#FFEDD5',
    svgContent: `
      <!-- Chapéu com Bandana Vermelha de Fogo -->
      <g>
        <circle cx="185" cy="130" r="54" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <circle cx="327" cy="130" r="54" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <circle cx="256" cy="105" r="68" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <!-- Faixa Bandana Vermelha Quente -->
        <rect x="166" y="166" width="180" height="46" rx="12" fill="#DC2626" stroke="#0C0A09" stroke-width="8"/>
        <!-- Chama de Fogo Central na Bandana -->
        <path d="M 256 173 Q 266 185 264 195 Q 260 205 256 205 Q 252 205 248 195 Q 246 185 256 173 Z" fill="#FED74C" stroke="#0C0A09" stroke-width="3"/>
        <path d="M 256 183 Q 260 190 258 198 Q 256 203 256 203 Q 254 203 252 198 Q 252 190 256 183 Z" fill="#F57820"/>
        <!-- Ponta da bandana amarrada atrás -->
        <polygon points="346,180 375,170 365,195" fill="#DC2626" stroke="#0C0A09" stroke-width="5"/>
        <polygon points="346,190 370,205 355,215" fill="#DC2626" stroke="#0C0A09" stroke-width="5"/>
      </g>

      <!-- Corpo -->
      <ellipse cx="256" cy="315" rx="145" ry="128" fill="#FED74C" stroke="#0C0A09" stroke-width="9"/>

      <!-- Bochechas Quentes -->
      <ellipse cx="170" cy="345" rx="25" ry="15" fill="#EA580C" opacity="0.55"/>
      <ellipse cx="342" cy="345" rx="25" ry="15" fill="#EA580C" opacity="0.55"/>

      <!-- Sobrancelhas Arrojadas / Determinadas -->
      <path d="M 186 262 L 226 274" stroke="#0C0A09" stroke-width="8" stroke-linecap="round"/>
      <path d="M 326 262 L 286 274" stroke="#0C0A09" stroke-width="8" stroke-linecap="round"/>

      <!-- Olhos com Foco e Fogo -->
      <g>
        <ellipse cx="206" cy="300" rx="18" ry="22" fill="#0C0A09"/>
        <circle cx="212" cy="292" r="7" fill="#FFFFFF"/>
      </g>
      <g>
        <ellipse cx="306" cy="300" rx="18" ry="22" fill="#0C0A09"/>
        <circle cx="312" cy="292" r="7" fill="#FFFFFF"/>
      </g>

      <!-- Bico Confiante -->
      <polygon points="256,312 280,336 256,358 232,336" fill="#F57820" stroke="#0C0A09" stroke-width="7"/>
    `,
  },

  // 7. MESTRE SUSHI / ZEN
  {
    id: 'nano-zen',
    name: 'Nano Mestre Zen',
    tagline: 'Cortes precisos e harmonia milenar',
    bgColor: '#F1F5F9',
    svgContent: `
      <!-- Chapéu com Faixa Hachimaki Tradicional Japonesa -->
      <g>
        <circle cx="185" cy="130" r="54" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <circle cx="327" cy="130" r="54" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <circle cx="256" cy="105" r="68" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <rect x="166" y="166" width="180" height="46" rx="12" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <!-- Sol Vermelho Hinomaru no centro da faixa -->
        <circle cx="256" cy="189" r="14" fill="#DC2626" stroke="#0C0A09" stroke-width="4"/>
        <!-- Nós da faixa samurai à esquerda -->
        <polygon points="166,180 138,172 148,195" fill="#FFFFFF" stroke="#0C0A09" stroke-width="5"/>
        <polygon points="166,192 142,208 156,216" fill="#FFFFFF" stroke="#0C0A09" stroke-width="5"/>
      </g>

      <!-- Corpo -->
      <ellipse cx="256" cy="315" rx="145" ry="128" fill="#FED74C" stroke="#0C0A09" stroke-width="9"/>

      <!-- Bochechas Suaves -->
      <ellipse cx="170" cy="345" rx="20" ry="12" fill="#F57820" opacity="0.35"/>
      <ellipse cx="342" cy="345" rx="20" ry="12" fill="#F57820" opacity="0.35"/>

      <!-- Sobrancelhas Zen Focadas -->
      <path d="M 188 266 Q 208 262 226 268" stroke="#0C0A09" stroke-width="7" stroke-linecap="round" fill="none"/>
      <path d="M 286 268 Q 304 262 324 266" stroke="#0C0A09" stroke-width="7" stroke-linecap="round" fill="none"/>

      <!-- Olhos Calmos e Atentos de Mestre -->
      <g>
        <ellipse cx="206" cy="298" rx="18" ry="16" fill="#0C0A09"/>
        <circle cx="212" cy="293" r="6" fill="#FFFFFF"/>
      </g>
      <g>
        <ellipse cx="306" cy="298" rx="18" ry="16" fill="#0C0A09"/>
        <circle cx="312" cy="293" r="6" fill="#FFFFFF"/>
      </g>

      <!-- Bico em Losango Perfeito -->
      <polygon points="256,310 276,332 256,354 236,332" fill="#F57820" stroke="#0C0A09" stroke-width="7"/>
    `,
  },

  // 8. ROCKSTAR / DESCOLADO
  {
    id: 'nano-rockstar',
    name: 'Nano Rockstar',
    tagline: 'Atitude, inovação e sabor explosivo',
    bgColor: '#E2E8F0',
    svgContent: `
      <!-- Chapéu Inclinado com Estilo Rockstar -->
      <g transform="rotate(8 256 150)">
        <circle cx="185" cy="130" r="54" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <circle cx="327" cy="130" r="54" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <circle cx="256" cy="105" r="68" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <rect x="166" y="166" width="180" height="46" rx="12" fill="#0C0A09" stroke="#0C0A09" stroke-width="8"/>
        <!-- Detalhe Relâmpago Amarelo na Faixa Preta -->
        <polygon points="254,172 264,188 258,190 262,204 248,190 254,188" fill="#FED74C"/>
      </g>

      <!-- Corpo -->
      <ellipse cx="256" cy="315" rx="145" ry="128" fill="#FED74C" stroke="#0C0A09" stroke-width="9"/>

      <!-- Bochechas -->
      <ellipse cx="170" cy="345" rx="22" ry="13" fill="#F57820" opacity="0.45"/>
      <ellipse cx="342" cy="345" rx="22" ry="13" fill="#F57820" opacity="0.45"/>

      <!-- Óculos de Sol Wayfarer Pretos Irreverentes -->
      <g>
        <!-- Lente Esquerda -->
        <polygon points="172,280 238,280 230,320 180,318" fill="#0C0A09" stroke="#0C0A09" stroke-width="7" stroke-linejoin="round"/>
        <!-- Reflexo Branco na Lente Esquerda -->
        <polygon points="180,285 194,285 186,312 182,312" fill="#FFFFFF" opacity="0.85"/>
        <!-- Ponte dos Óculos -->
        <rect x="236" y="284" width="40" height="9" rx="3" fill="#0C0A09"/>
        <!-- Lente Direita -->
        <polygon points="274,280 340,280 332,318 282,320" fill="#0C0A09" stroke="#0C0A09" stroke-width="7" stroke-linejoin="round"/>
        <!-- Reflexo Branco na Lente Direita -->
        <polygon points="282,285 296,285 288,312 284,312" fill="#FFFFFF" opacity="0.85"/>
        <!-- Hastes Laterais -->
        <line x1="172" y1="284" x2="148" y2="280" stroke="#0C0A09" stroke-width="7" stroke-linecap="round"/>
        <line x1="340" y1="284" x2="364" y2="280" stroke="#0C0A09" stroke-width="7" stroke-linecap="round"/>
      </g>

      <!-- Bico com Sorriso Descolado de Canto -->
      <polygon points="256,316 280,336 256,356 232,336" fill="#F57820" stroke="#0C0A09" stroke-width="7" transform="rotate(-5 256 336)"/>
    `,
  },

  // 9. SAUDÁVEL / ORGÂNICO
  {
    id: 'nano-healthy',
    name: 'Nano Verde & Fresco',
    tagline: 'Ingredientes orgânicos e vida saudável',
    bgColor: '#DCFCE7',
    svgContent: `
      <!-- Folhinha de Manjericão Brotando no Chapéu -->
      <g>
        <path d="M 256 68 C 240 45 220 55 228 72 C 234 85 256 90 256 90 C 256 90 278 85 284 72 C 292 55 272 45 256 68 Z" fill="#22C55E" stroke="#0C0A09" stroke-width="5"/>
        <line x1="256" y1="68" x2="256" y2="92" stroke="#0C0A09" stroke-width="4" stroke-linecap="round"/>
      </g>

      <!-- Chapéu -->
      <g>
        <circle cx="185" cy="130" r="54" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <circle cx="327" cy="130" r="54" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <circle cx="256" cy="105" r="68" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <rect x="166" y="166" width="180" height="46" rx="12" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <!-- Folha Verde na Faixa -->
        <circle cx="256" cy="189" r="10" fill="#86EFAC" stroke="#0C0A09" stroke-width="3"/>
        <path d="M 256 182 C 251 185 251 193 256 196 C 261 193 261 185 256 182 Z" fill="#15803D"/>
      </g>

      <!-- Corpo -->
      <ellipse cx="256" cy="315" rx="145" ry="128" fill="#FED74C" stroke="#0C0A09" stroke-width="9"/>

      <!-- Bochechas Suaves Verdinhas/Pêssego -->
      <ellipse cx="170" cy="345" rx="24" ry="14" fill="#86EFAC" opacity="0.6"/>
      <ellipse cx="342" cy="345" rx="24" ry="14" fill="#86EFAC" opacity="0.6"/>

      <!-- Olhos Alegres e Brilhantes de Saúde -->
      <g>
        <ellipse cx="206" cy="298" rx="19" ry="24" fill="#0C0A09"/>
        <circle cx="212" cy="288" r="8" fill="#FFFFFF"/>
        <circle cx="202" cy="308" r="4" fill="#86EFAC"/>
      </g>
      <g>
        <ellipse cx="306" cy="298" rx="19" ry="24" fill="#0C0A09"/>
        <circle cx="312" cy="288" r="8" fill="#FFFFFF"/>
        <circle cx="302" cy="308" r="4" fill="#86EFAC"/>
      </g>

      <!-- Bico -->
      <polygon points="256,310 278,334 256,358 234,334" fill="#F57820" stroke="#0C0A09" stroke-width="7"/>
    `,
  },

  // 10. ADVOGADO / TERMOS DE USO
  {
    id: 'nano-lawyer',
    name: 'Nano Advogado',
    tagline: 'Defensor dos seus direitos e da culinária justa',
    bgColor: '#EFF6FF',
    svgContent: `
      <!-- Chapéu de Chef com Estrela Jurídica Dourada -->
      <g>
        <circle cx="185" cy="130" r="54" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <circle cx="327" cy="130" r="54" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <circle cx="256" cy="105" r="68" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <!-- Dobras do chapéu -->
        <path d="M 230 115 Q 256 130 282 115" stroke="#0C0A09" stroke-width="6" stroke-linecap="round" fill="none"/>
        <path d="M 180 150 Q 195 130 205 155" stroke="#0C0A09" stroke-width="6" stroke-linecap="round" fill="none"/>
        <path d="M 332 150 Q 317 130 307 155" stroke="#0C0A09" stroke-width="6" stroke-linecap="round" fill="none"/>
        <!-- Faixa do Chapéu Azul Marinho -->
        <rect x="166" y="166" width="180" height="46" rx="12" fill="#1E3A8A" stroke="#0C0A09" stroke-width="8"/>
        <!-- Balança da Justiça em miniatura na faixa -->
        <line x1="256" y1="174" x2="256" y2="204" stroke="#FED74C" stroke-width="4"/>
        <line x1="244" y1="182" x2="268" y2="182" stroke="#FED74C" stroke-width="3"/>
        <path d="M 240 182 L 244 195 L 248 182" stroke="#FED74C" stroke-width="2" fill="none"/>
        <path d="M 264 182 L 268 195 L 272 182" stroke="#FED74C" stroke-width="2" fill="none"/>
      </g>

      <!-- Corpo / Cabeça Amarela -->
      <ellipse cx="256" cy="315" rx="145" ry="128" fill="#FED74C" stroke="#0C0A09" stroke-width="9"/>

      <!-- Bochechas Rosadas -->
      <ellipse cx="170" cy="345" rx="22" ry="13" fill="#F57820" opacity="0.45"/>
      <ellipse cx="342" cy="345" rx="22" ry="13" fill="#F57820" opacity="0.45"/>

      <!-- Sobrancelhas Intelectuais e Atentas -->
      <path d="M 184 252 Q 206 244 228 252" stroke="#0C0A09" stroke-width="6" stroke-linecap="round" fill="none"/>
      <path d="M 284 252 Q 306 244 328 252" stroke="#0C0A09" stroke-width="6" stroke-linecap="round" fill="none"/>

      <!-- Óculos Redondos de Advogado com Armação Preta Marcante -->
      <g>
        <circle cx="206" cy="298" r="32" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <ellipse cx="206" cy="298" rx="15" ry="19" fill="#0C0A09"/>
        <circle cx="210" cy="292" r="6" fill="#FFFFFF"/>
        <!-- Ponte dos Óculos -->
        <path d="M 238 296 Q 256 290 274 296" stroke="#0C0A09" stroke-width="8" stroke-linecap="round" fill="none"/>
        <!-- Lente Direita -->
        <circle cx="306" cy="298" r="32" fill="#FFFFFF" stroke="#0C0A09" stroke-width="8"/>
        <ellipse cx="306" cy="298" rx="15" ry="19" fill="#0C0A09"/>
        <circle cx="310" cy="292" r="6" fill="#FFFFFF"/>
        <!-- Hastes dos Óculos -->
        <line x1="174" y1="298" x2="148" y2="295" stroke="#0C0A09" stroke-width="7" stroke-linecap="round"/>
        <line x1="338" y1="298" x2="364" y2="295" stroke="#0C0A09" stroke-width="7" stroke-linecap="round"/>
      </g>

      <!-- Bico em Losango -->
      <polygon points="256,316 276,338 256,360 236,338" fill="#F57820" stroke="#0C0A09" stroke-width="7"/>

      <!-- Colarinho Social e Gravata de Advogado -->
      <g>
        <!-- Colarinho Branco -->
        <polygon points="230,378 256,400 240,418" fill="#FFFFFF" stroke="#0C0A09" stroke-width="4"/>
        <polygon points="282,378 256,400 272,418" fill="#FFFFFF" stroke="#0C0A09" stroke-width="4"/>
        <!-- Gravata Vermelha Vinho / Bordeaux Formal -->
        <polygon points="250,396 262,396 266,428 256,438 246,428" fill="#991B1B" stroke="#0C0A09" stroke-width="5"/>
        <rect x="250" y="392" width="12" height="7" rx="2" fill="#B91C1C" stroke="#0C0A09" stroke-width="3"/>
      </g>

      <!-- Livro da Lei / Vade Mecum na lateral -->
      <g transform="translate(330, 360) rotate(12)">
        <rect x="0" y="0" width="46" height="58" rx="6" fill="#1E3A8A" stroke="#0C0A09" stroke-width="6"/>
        <rect x="0" y="0" width="10" height="58" rx="3" fill="#991B1B" stroke="#0C0A09" stroke-width="4"/>
        <line x1="16" y1="16" x2="38" y2="16" stroke="#FED74C" stroke-width="3"/>
        <line x1="16" y1="26" x2="38" y2="26" stroke="#FED74C" stroke-width="3"/>
        <line x1="16" y1="36" x2="32" y2="36" stroke="#FED74C" stroke-width="3"/>
      </g>
    `,
  },
];

async function generate() {
  const rootDir = process.cwd().endsWith('backend') ? path.resolve(process.cwd(), '..') : process.cwd();
  const mobileAssetsDir = path.join(rootDir, 'mobile', 'assets', 'nano');
  const webPublicDir = path.join(rootDir, 'frontend', 'public', 'avatars', 'nano');
  const mobilePresetsTsPath = path.join(rootDir, 'mobile', 'src', 'constants', 'nanoAvatars.ts');
  const webPresetsTsPath = path.join(rootDir, 'frontend', 'src', 'constants', 'nanoAvatars.ts');

  fs.mkdirSync(mobileAssetsDir, { recursive: true });
  fs.mkdirSync(webPublicDir, { recursive: true });

  const generatedList: Array<{
    id: string;
    name: string;
    tagline: string;
    url: string;
    base64Uri: string;
  }> = [];

  console.log(`🚀 Iniciando geração de ${AVATARS.length} avatares do mascote Nano...`);

  for (const avatar of AVATARS) {
    const fullSvg = `
      <svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
        <!-- Fundo Circular Neo-Brutalista -->
        <circle cx="256" cy="256" r="248" fill="${avatar.bgColor}" stroke="#0C0A09" stroke-width="12"/>
        ${avatar.svgContent}
      </svg>
    `.trim();

    // Renderiza PNG 512x512
    const pngBuffer = await sharp(Buffer.from(fullSvg))
      .resize(512, 512)
      .png({ quality: 95, compressionLevel: 9 })
      .toBuffer();

    const fileName = `${avatar.id}.png`;
    const mobilePath = path.join(mobileAssetsDir, fileName);
    const webPath = path.join(webPublicDir, fileName);

    fs.writeFileSync(mobilePath, pngBuffer);
    fs.writeFileSync(webPath, pngBuffer);

    const base64Uri = `data:image/png;base64,${pngBuffer.toString('base64')}`;

    generatedList.push({
      id: avatar.id,
      name: avatar.name,
      tagline: avatar.tagline,
      url: `/avatars/nano/${fileName}`,
      base64Uri,
    });

    console.log(`  ✅ Gerado ${avatar.id}: ${pngBuffer.length} bytes`);
  }

  // Gera o arquivo TypeScript de constantes com os avatares prontos
  const tsContent = `/**
 * Avatares Oficiais do Mascote Nano do Tempera
 * Gerados automaticamente com proporções Neo-Brutalistas perfeitas.
 */

export interface NanoAvatarPreset {
  id: string;
  name: string;
  tagline: string;
  url: string;
  base64Uri: string;
}

export const NANO_AVATAR_PRESETS: NanoAvatarPreset[] = ${JSON.stringify(generatedList, null, 2)};
`;

  fs.writeFileSync(mobilePresetsTsPath, tsContent);
  fs.writeFileSync(webPresetsTsPath, tsContent);

  console.log('🎉 Todos os avatares foram gerados e sincronizados com sucesso!');
}

generate().catch((err) => {
  console.error('❌ Erro na geração:', err);
  process.exit(1);
});
