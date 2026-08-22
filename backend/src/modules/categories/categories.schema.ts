export interface Category {
  id: string;
  name: string;
  tag: string;
  description: string;
  color: string;
  img: string;
}

export interface ListCategoriesResponse {
  total: number;
  categories: Category[];
}
