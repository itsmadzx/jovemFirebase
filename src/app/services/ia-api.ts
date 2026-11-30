// Conversa direta com uma API gratuita de IA, sem SDK e sem App Check.
// Aceita chave do Google AI Studio (Gemini) ou do Groq (começa com "gsk_").

export interface Turno {
  de: 'pessoa' | 'ia';
  texto: string;
}

export interface Falha {
  explicacao: string;
  detalhe: string;
}

// Se um modelo não responder, tenta o próximo
const GEMINI = ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-2.5-flash'];
const GROQ = ['llama-3.3-70b-versatile', 'openai/gpt-oss-20b', 'llama-3.1-8b-instant'];

export async function perguntarIa(chave: string, instrucao: string, turnos: Turno[]): Promise<string> {
  const groq = chave.startsWith('gsk_');
  // A conversa precisa começar por uma mensagem da pessoa
  const inicio = turnos.findIndex(t => t.de === 'pessoa');
  const conversa = turnos.slice(Math.max(0, inicio));

  let falha: Falha | undefined;

  for (const modelo of groq ? GROQ : GEMINI) {
    const limite = new AbortController();
    const relogio = setTimeout(() => limite.abort(), 25000);

    try {
      const resposta = await fetch(
        groq
          ? 'https://api.groq.com/openai/v1/chat/completions'
          : `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`,
        {
          method: 'POST',
          signal: limite.signal,
          headers: {
            'Content-Type': 'application/json',
            ...(groq ? { Authorization: `Bearer ${chave}` } : { 'x-goog-api-key': chave })
          },
          body: JSON.stringify(groq
            ? {
              model: modelo,
              messages: [
                { role: 'system', content: instrucao },
                ...conversa.map(t => ({ role: t.de === 'pessoa' ? 'user' : 'assistant', content: t.texto }))
              ]
            }
            : {
              systemInstruction: { parts: [{ text: instrucao }] },
              contents: conversa.map(t => ({
                role: t.de === 'pessoa' ? 'user' : 'model',
                parts: [{ text: t.texto }]
              }))
            })
        });

      const dados = await resposta.json().catch(() => null);

      if (!resposta.ok) {
        const detalhe = `${resposta.status} ${modelo}: ${dados?.error?.message ?? resposta.statusText}`;
        const atual = explicar(resposta.status, detalhe);
        // Chave recusada: trocar de modelo não adianta
        if (resposta.status === 401 || resposta.status === 403 || /api.?key/i.test(detalhe)) {
          falha = atual;
          break;
        }
        // O erro mais útil é o primeiro que não seja "modelo inexistente"
        if (!falha || falha.detalhe.startsWith('404')) {
          falha = atual;
        }
        continue;
      }

      const texto: string = groq
        ? dados?.choices?.[0]?.message?.content ?? ''
        : (dados?.candidates?.[0]?.content?.parts ?? [])
          .filter((p: { thought?: boolean }) => !p.thought)
          .map((p: { text?: string }) => p.text ?? '')
          .join('');
      const limpo = texto.replace(/\*\*|^#+\s*/gm, '').trim();

      if (limpo) {
        return limpo;
      }
      falha = { explicacao: 'A IA não gerou resposta para essa mensagem. Tente escrever de outro jeito.', detalhe: `${modelo}: resposta vazia` };
    } catch (erro) {
      falha = {
        explicacao: 'Não houve resposta. Confira a internet e tente de novo.',
        detalhe: `${modelo}: ${String((erro as Error)?.message ?? erro)}`
      };
    } finally {
      clearTimeout(relogio);
    }
  }

  throw { ...falha!, detalhe: falha!.detalhe.slice(0, 300) };
}

function explicar(status: number, detalhe: string): Falha {
  let explicacao = 'A IA respondeu com um erro. Tente de novo em instantes.';

  if (status === 401 || status === 403 || /api.?key/i.test(detalhe)) {
    explicacao = 'A chave foi recusada. Gere uma chave nova e cole aqui em "Trocar chave".';
  } else if (status === 429) {
    explicacao = 'O limite gratuito foi atingido. Aguarde um minuto e tente de novo.';
  } else if (status === 404) {
    explicacao = 'Nenhum modelo de IA disponível para esta chave.';
  } else if (status >= 500) {
    explicacao = 'O serviço de IA está instável agora. Tente de novo em instantes.';
  }
  return { explicacao, detalhe };
}
