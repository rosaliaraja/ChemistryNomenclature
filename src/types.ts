export type BinaryCompoundType = 'oxide' | 'hydride' | 'binary_salt' | 'random';
export type Nomenclature = 'stock' | 'traditional';
export type QuestionType = 'formula_to_name' | 'name_to_formula';

export interface Question {
  id: string;
  type: QuestionType;
  nomenclature: Nomenclature;
  compoundType: BinaryCompoundType;
  formula: string;
  name: string;
  explanation: string;
}

export interface ExamState {
  questions: Question[];
  currentIndex: number;
  userAnswers: string[];
  isFinished: boolean;
  score: number;
}
