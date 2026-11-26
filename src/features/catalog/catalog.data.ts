import macaco1 from '../../img/macaco1.webp'
import macaco2 from '../../img/macaco2.webp'
import macaco3 from '../../img/macaco3.webp'
import macaco4 from '../../img/macaco4.webp'
import type { NFTItem } from './catalog.types'

const descriptions = [
  'Um colecionável digital finalizado à mão da coleção Kurio Editions, verificado na Ethereum, com arte desbloqueável e acesso para colecionadores.',
  'Uma peça criada para celebrar a cultura digital e as novas formas de expressão de artistas independentes.',
  'Arte original com detalhes únicos, registrada na blockchain para preservar sua procedência e autenticidade.',
  'Uma edição especial que combina cores, personalidade e a visão de uma comunidade criativa global.',
]

const traits = [
  [{ trait: 'Óculos', value: 'Esmeralda' }, { trait: 'Roupa', value: 'Jaqueta Kurio' }, { trait: 'Fundo', value: 'Lima suave' }],
  [{ trait: 'Acessório', value: 'Capuz violeta' }, { trait: 'Expressão', value: 'Serena' }, { trait: 'Fundo', value: 'Verde névoa' }],
  [{ trait: 'Óculos', value: 'Visor noturno' }, { trait: 'Roupa', value: 'Manto creme' }, { trait: 'Raridade', value: 'Rara' }],
  [{ trait: 'Acessório', value: 'Fones solares' }, { trait: 'Roupa', value: 'Jaqueta âmbar' }, { trait: 'Fundo', value: 'Verde claro' }],
]

const editions = [
  { name: 'Emerald Ape', handle: '@lunacosta', collection: 'Kurio Apes' },
  { name: 'Sage Hood', handle: '@rafamello', collection: 'Kurio Portraits' },
  { name: 'Never Vast', handle: '@ninasato', collection: 'After Hours' },
  { name: 'Golden Beat', handle: '@theoluz', collection: 'Kurio Frequencies' },
]

export const nfts: NFTItem[] = Array.from({ length: 24 }, (_, index) => {
  const variant = index % 4
  const number = String(index + 1).padStart(3, '0')
  const price = [1.19, 0.84, 1.72, 0.69, 2.15, 0.95][index % 6]
  return {
    id: `kurio-${number}`,
    name: `${editions[variant].name} #${String(index + 42).padStart(3, '0')}`,
    collection: editions[variant].collection,
    artist: ['Luna Costa', 'Rafa Mello', 'Nina Sato', 'Theo Luz'][variant],
    artistHandle: editions[variant].handle,
    price: price.toFixed(2),
    previousPrice: index % 3 === 0 ? (price * 1.18).toFixed(2) : undefined,
    image: [macaco1, macaco2, macaco3, macaco4][variant],
    category: ['Arte digital', 'Fotografia', 'Música', 'Arte 3D'][variant],
    edition: index % 4 === 0 ? '1/1' : `1/${[10, 25, 50, 100][index % 4]}`,
    supply: [1, 10, 25, 50, 100][index % 5],
    available: [1, 8, 19, 37, 82][index % 5],
    auction: index % 6 === 2,
    description: descriptions[variant],
    blockchain: index % 2 === 0 ? 'Ethereum' : 'Polygon',
    contract: '0x7A42...19E8',
    tokenId: String(42 + index).padStart(4, '0'),
    attributes: traits[variant],
    reviews: [19, 7, 12, 31, 5][index % 5],
  }
})
