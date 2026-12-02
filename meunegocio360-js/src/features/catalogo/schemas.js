import { z } from 'zod'
import {
  converterPrecoBRLParaDecimal,
  precoDentroDoLimite,
} from '../../shared/lib/preco.js'

const textoOpcional = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || null)

export const itemCatalogoSchema = z
  .object({
    tipo: z
      .string()
      .refine(
        (value) => value === 'PRODUTO' || value === 'SERVICO',
        'Selecione o tipo.',
      ),
    codigo: textoOpcional.pipe(
      z.union([
        z.string().max(40, 'O código deve ter no máximo 40 caracteres.'),
        z.null(),
      ]),
    ),
    nome: z
      .string()
      .trim()
      .min(2, 'Informe o nome.')
      .max(150, 'O nome deve ter no máximo 150 caracteres.'),
    descricao: textoOpcional.pipe(
      z.union([
        z.string().max(500, 'A descrição deve ter no máximo 500 caracteres.'),
        z.null(),
      ]),
    ),
    categoriaId: z.string(),
    unidade: z
      .string()
      .trim()
      .min(1, 'Informe a unidade.')
      .max(6, 'A unidade deve ter no máximo 6 caracteres.')
      .transform((value) => value.toUpperCase()),
    preco: z.string(),
  })
  .superRefine((values, context) => {
    const decimal = converterPrecoBRLParaDecimal(values.preco)
    if (!String(values.preco ?? '').trim()) {
      context.addIssue({
        code: 'custom',
        path: ['preco'],
        message: 'Informe o preço.',
      })
    } else if (!decimal) {
      context.addIssue({
        code: 'custom',
        path: ['preco'],
        message: 'Informe um preço válido.',
      })
    } else if (decimal.startsWith('-')) {
      context.addIssue({
        code: 'custom',
        path: ['preco'],
        message: 'O preço não pode ser negativo.',
      })
    } else if (!precoDentroDoLimite(decimal)) {
      context.addIssue({
        code: 'custom',
        path: ['preco'],
        message: 'O preço deve ser de até R$ 9.999.999.999,99.',
      })
    }
  })
  .transform((values) => ({
    ...values,
    codigo: values.codigo || null,
    descricao: values.descricao || null,
    categoriaId: values.categoriaId || null,
    preco: converterPrecoBRLParaDecimal(values.preco),
  }))

export const categoriaSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(2, 'Informe o nome.')
    .max(80, 'O nome deve ter no máximo 80 caracteres.'),
})
