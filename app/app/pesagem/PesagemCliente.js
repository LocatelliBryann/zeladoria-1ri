'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { registrarPesagem } from '../../acoes/pesagens';

const MATERIAIS = [
  { chave: 'papel', nome: 'Papel', cor: 'var(--papel)' },
  { chave: 'plastico', nome: 'Plástico', cor: 'var(--plastico)' },
  { chave: 'metal', nome: 'Metal', cor: 'var(--metal)' },
  { chave: 'vidro', nome: 'Vidro', cor: 'var(--vidro)' },
];

function QuadroAssinatura({ onChange, limparSinal }) {
  const canvas = useRef(null);
  const desenhando = useRef(false);
  const ultimo = useRef(null);
  const tracos = useRef(0);

  // Ajusta o tamanho interno do canvas à tela. Ao mudar de tamanho (girar o tablet, barra de rolagem),
  // copia o que já foi desenhado para não apagar a assinatura.
  function ajustar(limpar) {
    const c = canvas.current;
    const r = c.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(r.width * dpr);
    const h = Math.round(r.height * dpr);
    if (!limpar && c.width === w && c.height === h) return;
    let copia = null;
    if (!limpar && tracos.current > 0 && c.width && c.height) {
      copia = document.createElement('canvas');
      copia.width = c.width;
      copia.height = c.height;
      copia.getContext('2d').drawImage(c, 0, 0);
    }
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (copia) ctx.drawImage(copia, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#15284a';
    if (limpar) {
      tracos.current = 0;
      onChange(null);
    }
  }

  useEffect(() => {
    ajustar(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [limparSinal]);

  useEffect(() => {
    const obs = new ResizeObserver(() => ajustar(false));
    obs.observe(canvas.current);
    return () => obs.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function ponto(e) {
    const r = canvas.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function exportar() {
    // Recorta só a área assinada e reduz para no máximo 600 x 200 px, para guardar leve no banco
    // e aparecer em bom tamanho no formulário impresso.
    const c = canvas.current;
    if (!tracos.current) return onChange(null);
    const { data, width, height } = c.getContext('2d').getImageData(0, 0, c.width, c.height);
    let x0 = width, y0 = height, x1 = -1, y1 = -1;
    for (let y = 0; y < height; y += 2) {
      for (let x = 0; x < width; x += 2) {
        if (data[(y * width + x) * 4 + 3] > 0) {
          if (x < x0) x0 = x; if (x > x1) x1 = x;
          if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
      }
    }
    if (x1 < 0) return onChange(null);
    const pad = 12;
    x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
    x1 = Math.min(width, x1 + pad); y1 = Math.min(height, y1 + pad);
    const w = x1 - x0, h = y1 - y0;
    const escala = Math.min(1, 600 / w, 200 / h);
    const out = document.createElement('canvas');
    out.width = Math.max(1, Math.round(w * escala));
    out.height = Math.max(1, Math.round(h * escala));
    out.getContext('2d').drawImage(c, x0, y0, w, h, 0, 0, out.width, out.height);
    onChange(out.toDataURL('image/png'));
  }

  return (
    <canvas
      ref={canvas}
      aria-label="Quadro para assinar com o dedo"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        desenhando.current = true;
        ultimo.current = ponto(e);
        const ctx = canvas.current.getContext('2d');
        ctx.beginPath();
        ctx.arc(ultimo.current.x, ultimo.current.y, 1.2, 0, Math.PI * 2);
        ctx.fillStyle = '#15284a';
        ctx.fill();
      }}
      onPointerMove={(e) => {
        if (!desenhando.current) return;
        const p = ponto(e);
        const ctx = canvas.current.getContext('2d');
        ctx.beginPath();
        ctx.moveTo(ultimo.current.x, ultimo.current.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ultimo.current = p;
      }}
      onPointerUp={() => {
        if (!desenhando.current) return;
        desenhando.current = false;
        tracos.current += 1;
        exportar();
      }}
      onPointerCancel={() => { desenhando.current = false; }}
    />
  );
}

export default function PesagemCliente({ hoje }) {
  const router = useRouter();
  const [data, setData] = useState(hoje);
  const [kg, setKg] = useState({ papel: '', plastico: '', metal: '', vidro: '' });
  const [observacao, setObservacao] = useState('');
  const [assinatura, setAssinatura] = useState(null);
  const [limpar, setLimpar] = useState(0);
  const [msg, setMsg] = useState(null);
  const [salvando, iniciar] = useTransition();

  function registrar(e) {
    e.preventDefault();
    setMsg(null);
    iniciar(async () => {
      const r = await registrarPesagem({ data, ...kg, observacao, assinatura });
      if (r?.erro) return setMsg({ tipo: 'erro', texto: r.erro });
      setMsg({ tipo: 'sucesso', texto: 'Pesagem registrada e assinada.' });
      setKg({ papel: '', plastico: '', metal: '', vidro: '' });
      setObservacao('');
      setLimpar((n) => n + 1);
      router.refresh();
    });
  }

  return (
    <form onSubmit={registrar} className="pilha" style={{ '--gap': '24px' }}>
      <div style={{ maxWidth: 260 }}>
        <label className="rotulo" htmlFor="data">Data da coleta</label>
        <input id="data" type="date" className="campo" value={data} max={hoje} onChange={(e) => setData(e.target.value)} required />
      </div>

      <div className="materiais">
        {MATERIAIS.map((m) => (
          <div key={m.chave} className={`material ${m.chave}`} style={{ '--cor': m.cor }}>
            <label htmlFor={`kg-${m.chave}`}>{m.nome}</label>
            <div className="entrada-kg">
              <input
                id={`kg-${m.chave}`}
                inputMode="decimal"
                placeholder="0"
                autoComplete="off"
                value={kg[m.chave]}
                onChange={(e) => setKg({ ...kg, [m.chave]: e.target.value.replace(/[^0-9.,]/g, '') })}
              />
              <span>kg</span>
            </div>
          </div>
        ))}
      </div>

      <div>
        <label className="rotulo" htmlFor="obs-pesagem">Observação (opcional)</label>
        <input id="obs-pesagem" className="campo" value={observacao} onChange={(e) => setObservacao(e.target.value)} maxLength={300} placeholder="Ex.: caixas de papelão da mudança do arquivo" />
      </div>

      <div>
        <span className="rotulo">Assinatura</span>
        <div className="quadro-assinatura">
          <QuadroAssinatura onChange={setAssinatura} limparSinal={limpar} />
          <div className="linha-ass" />
          <span className="legenda">Assine aqui com o dedo</span>
          <button type="button" className="botao claro mini limpar" onClick={() => setLimpar((n) => n + 1)}>Limpar</button>
        </div>
      </div>

      {msg && <p className={`aviso ${msg.tipo}`} role={msg.tipo === 'erro' ? 'alert' : 'status'}>{msg.texto}</p>}
      <button type="submit" className="botao ok grande" disabled={salvando || !assinatura}>
        {salvando ? 'Registrando…' : assinatura ? 'Assinar e registrar' : 'Assine para registrar'}
      </button>
    </form>
  );
}
