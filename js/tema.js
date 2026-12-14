// ============================================================
// tema.js — cor do app (Ajustes › Cor do app).
// Muda só o "acento" do modo app (botões, abas, anéis, mapa).
// As cores das fases do treino NÃO mudam: são sinal de longe
// (amarelo aquece, vermelho trabalha, azul respira, verde venceu).
// ============================================================

export const TEMAS = [
  { id: 'roxo',    nome: 'Roxo',    cor: '#8b7cff' },
  { id: 'azul',    nome: 'Azul',    cor: '#4da3ff' },
  { id: 'ciano',   nome: 'Ciano',   cor: '#22d3ee' },
  { id: 'verde',   nome: 'Verde',   cor: '#3ddc97' },
  { id: 'laranja', nome: 'Laranja', cor: '#ff9f43' },
  { id: 'rosa',    nome: 'Rosa',    cor: '#ff6fb5' },
  { id: 'dourado', nome: 'Dourado', cor: '#f5c542' },
];

/** Aplica a cor no <html> (o CSS faz o resto). */
export function aplicarTema(id) {
  const valido = TEMAS.some((t) => t.id === id) ? id : 'roxo';
  document.documentElement.dataset.tema = valido;
}
