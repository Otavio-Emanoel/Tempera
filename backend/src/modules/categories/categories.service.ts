import type { Category, ListCategoriesResponse } from './categories.schema.js';

export class CategoriesService {
  private categories: Category[] = [
    {
      id: 'aves-grelhados',
      name: 'Aves & Grelhados',
      tag: 'Proteico',
      description: 'Proteínas grelhadas e suculentas com temperos naturais.',
      color: '#FEF3C7',
      img: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'especiais-brasileiros',
      name: 'Especiais Brasileiros',
      tag: 'Anti-inflamatório',
      description: 'Pratos com alma brasileira e fácil digestão.',
      color: '#DCFCE7',
      img: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'bowls-acai',
      name: 'Bowls & Açaí',
      tag: 'Energético',
      description: 'Superalimentos energéticos com frutas e sementes.',
      color: '#FCE7F3',
      img: 'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'massas-risotos',
      name: 'Massas & Risotos',
      tag: 'Sem Glúten',
      description: 'Massas e risotos aveludados 100% sem glúten.',
      color: '#E0F2FE',
      img: 'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'lanches-fit',
      name: 'Lanches & FIT',
      tag: 'Rápido',
      description: 'Panquecas e lanches proteicos prontos em 15 minutos.',
      color: '#FEE2E2',
      img: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'sopas-cremes',
      name: 'Sopas & Cremes',
      tag: 'Zero Lactose',
      description: 'Sopas quentinhas e cremes de digestão leve.',
      color: '#FFEDD5',
      img: 'https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'saladas-fresh',
      name: 'Saladas & Fresh',
      tag: 'Vegano',
      description: 'Saladas crocantes e vegetais frescos selecionados.',
      color: '#E9D5FF',
      img: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'asiaticos-poke',
      name: 'Asiáticos & Poke',
      tag: 'Ômega 3',
      description: 'Poke bowls frescos de salmão marinados.',
      color: '#CCFBF1',
      img: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80',
    },
  ];

  async listCategories(): Promise<ListCategoriesResponse> {
    return {
      total: this.categories.length,
      categories: this.categories,
    };
  }
}

export const categoriesService = new CategoriesService();
