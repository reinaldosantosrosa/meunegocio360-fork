import { z } from 'zod'
import {
  moedaParaCentavos,
  quantidadeParaMilesimos,
} from '../../shared/lib/money.js'

const clienteSchema = z
  .object({
    id: z.string().uuid('Selecione o cliente.'),
    nome: z.string().optional(),
    documento: z.string().optional(),
  })
  .nullable()
  .refine((cliente) => Boolean(cliente?.id), 'Selecione o cliente.')

const linhaSchema = z.object({
  itemCatalogo: z
    .object({
      id: z.string().uuid(),
      nome: z.string(),
      codigo: z.string().nullable().optional(),
      tipo: z.enum(['PRODUTO', 'SERVICO']),
      unidade: z.string().optional(),
      preco: z.string(),
    })
    .nullable()
    .refine((item) => Boolean(item?.id), 'Selecione um item do catálogo.'),
  quantidade: z
    .string()
    .trim()
    .refine((value) => {
      const quantity = quantidadeParaMilesimos(value)
      return quantity !== null && quantity > 0n && quantity <= 999999999n
    }, 'Informe uma quantidade maior que zero.'),
  precoUnitario: z
    .string()
    .trim()
    .superRefine((value, context) => {
      const price = moedaParaCentavos(value)
      if (price === null) {
        context.addIssue({
          code: 'custom',
          message: 'Informe o preço.',
        })
      } else if (price < 0n) {
        context.addIssue({
          code: 'custom',
          message: 'O preço não pode ser negativo.',
        })
      } else if (price > 999999999999n) {
        context.addIssue({
          code: 'custom',
          message: 'O preço excede o limite permitido.',
        })
      }
    }),
})

export const vendaSchema = z.object({
  cliente: clienteSchema,
  dataVenda: z.string().min(1, 'Informe a data da venda.'),
  observacao: z
    .string()
    .max(500, 'A observação deve ter no máximo 500 caracteres.'),
  itens: z.array(linhaSchema).max(100, 'A venda aceita no máximo 100 itens.'),
})

export const confirmacaoSchema = z
  .object({
    dataVenda: z.string(),
    parcelas: z.coerce
      .number()
      .int()
      .min(1, 'Selecione de 1 a 12 parcelas.')
      .max(12, 'Selecione de 1 a 12 parcelas.'),
    primeiroVencimento: z.string().min(1, 'Informe o primeiro vencimento.'),
  })
  .superRefine((values, context) => {
    if (values.primeiroVencimento < values.dataVenda) {
      context.addIssue({
        code: 'custom',
        path: ['primeiroVencimento'],
        message: 'O vencimento não pode ser anterior à data da venda.',
      })
    }
  })

export const cancelamentoSchema = z.object({
  motivo: z
    .string()
    .trim()
    .min(5, 'Informe um motivo com ao menos 5 caracteres.')
    .max(300, 'O motivo deve ter no máximo 300 caracteres.'),
})
