import { GoogleGenAI, Type } from "@google/genai";
import { Question, QuestionType, BinaryCompoundType, Nomenclature } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

export const generateQuestion = async (
  compoundType: BinaryCompoundType, 
  nomenclature: Nomenclature,
  questionType: QuestionType
): Promise<Question> => {
  const prompt = `Genera una pregunta de formulación química inorgánica para nivel Bachillerato (España).
  - Tipo de compuesto: ${compoundType === 'random' ? 'Cualquier compuesto binario (óxidos, hidruros, sales binarias)' : compoundType}.
  - Nomenclatura objetivo: ${nomenclature}.
  - Formato de pregunta: ${questionType === 'name_to_formula' ? 'Dada el nombre, dame la fórmula' : 'Dada la fórmula, dame el nombre'}.
  
  Devuelve un objeto JSON con los campos:
  - formula: La fórmula química (ej. "Fe2O3").
  - name: El nombre correcto en la nomenclatura ${nomenclature}.
  - explanation: Una breve explicación de por qué es así (valencias, prefijos, etc.).
  - compoundType: El tipo de compuesto detectado.
  
  Asegúrate de que sean compuestos que un alumno de Bachillerato debería conocer.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          formula: { type: Type.STRING },
          name: { type: Type.STRING },
          explanation: { type: Type.STRING },
          compoundType: { type: Type.STRING }
        },
        required: ["formula", "name", "explanation", "compoundType"]
      }
    }
  });

  const data = JSON.parse(response.text || "{}");
  
  return {
    id: Math.random().toString(36).substr(2, 9),
    type: questionType,
    nomenclature: nomenclature,
    compoundType: data.compoundType as BinaryCompoundType,
    formula: data.formula,
    name: data.name,
    explanation: data.explanation
  };
};

export const generateQuestionsBatch = async (
  count: number
): Promise<Question[]> => {
  const prompt = `Genera un lote de ${count} preguntas de formulación química inorgánica para nivel Bachillerato (España).
  - Compuestos: Binarios (óxidos, hidruros, sales binarias).
  - Nomenclaturas: Alterna aleatoriamente entre Stock y Tradicional.
  - Formato: Alterna ESTRICTAMENTE entre 'Dada la fórmula, dame el nombre' y 'Dado el nombre, dame la fórmula'.
  
  Devuelve un ARRAY de objetos JSON, cada uno con los campos:
  - formula: La fórmula química (ej. "Fe2O3").
  - name: El nombre correcto.
  - explanation: Breve explicación.
  - compoundType: Tipo de compuesto (óxido, hidruro, etc.).
  - nomenclature: 'stock' o 'traditional'.
  - type: 'formula_to_name' o 'name_to_formula'.
  
  Asegúrate de que sean compuestos variados y aptos para Bachillerato.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            formula: { type: Type.STRING },
            name: { type: Type.STRING },
            explanation: { type: Type.STRING },
            compoundType: { type: Type.STRING },
            nomenclature: { type: Type.STRING },
            type: { type: Type.STRING }
          },
          required: ["formula", "name", "explanation", "compoundType", "nomenclature", "type"]
        }
      }
    }
  });

  const rawData = JSON.parse(response.text || "[]");
  
  return rawData.map((data: any) => ({
    id: Math.random().toString(36).substr(2, 9),
    type: data.type as QuestionType,
    nomenclature: data.nomenclature as Nomenclature,
    compoundType: data.compoundType as BinaryCompoundType,
    formula: data.formula,
    name: data.name,
    explanation: data.explanation
  }));
};
export const validateAnswer = async (
  userAnswer: string,
  correctAnswer: string,
  question: Question
): Promise<{ isCorrect: boolean; feedback: string }> => {
  const prompt = `Evalúa si la siguiente respuesta de formulación química es correcta.
  Pregunta: ${question.type === 'name_to_formula' ? 'Fórmula de ' + question.name : 'Nombre de ' + question.formula}
  Respuesta esperada: ${correctAnswer}
  Respuesta del usuario: ${userAnswer}
  Nomenclatura usada: ${question.nomenclature}
  
  Reglas:
  1. Si es fórmula, ignora subíndices mal puestos (ej. Fe2O3 vs Fe2O3 escrito plano).
  2. Si es nombre, sé permisivo con tildes pero estricto con la nomenclatura ${question.nomenclature}.
  3. Si la respuesta es sinónima o igualmente válida aunque varíe mínimamente, dalo por bueno.
  
  Devuelve JSON:
  - isCorrect: booleano.
  - feedback: explicación corta si falló, o refuerzo positivo si acertó.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          isCorrect: { type: Type.BOOLEAN },
          feedback: { type: Type.STRING }
        },
        required: ["isCorrect", "feedback"]
      }
    }
  });

  return JSON.parse(response.text || '{"isCorrect": false, "feedback": "Error al validar"}');
};
