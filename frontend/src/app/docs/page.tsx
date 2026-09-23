'use client';

import React from 'react';
import Link from 'next/link';
import {
  FileText,
  CheckCircle2,
  Cpu,
  Layers,
  ShieldCheck,
  ArrowLeft,
  Download,
  Terminal,
  ExternalLink,
} from 'lucide-react';
import AppHeader from '../../components/layout/AppHeader';

export default function DocsPage() {
  const testResults = [
    { code: 'CT-01', name: 'Login com Sucesso e Redirecionamento ao Feed', status: 'Passed', time: '7.0s', module: 'Autenticação' },
    { code: 'CT-02', name: 'Alerta visual para campos em branco', status: 'Passed', time: '5.3s', module: 'Autenticação' },
    { code: 'CT-03', name: 'Alerta para sintaxe inválida de e-mail', status: 'Passed', time: '4.8s', module: 'Autenticação' },
    { code: 'CT-04', name: 'Alternância de visibilidade da senha (Eye/EyeOff)', status: 'Passed', time: '4.5s', module: 'Autenticação' },
    { code: 'CT-05', name: 'Navegação em Modo Visitante (Guest Mode)', status: 'Passed', time: '10.9s', module: 'Acessibilidade' },
    { code: 'CT-06', name: 'Renderização da Lista de Compras Inteligente', status: 'Passed', time: '6.4s', module: 'Lista de Compras' },
    { code: 'CT-07', name: 'Adição rápida de novo ingrediente na lista', status: 'Passed', time: '6.0s', module: 'Lista de Compras' },
    { code: 'CT-08', name: 'Marcação de item comprado (line-through)', status: 'Passed', time: '2.3s', module: 'Lista de Compras' },
    { code: 'CT-09A', name: 'Carregamento do Feed com catálogo de receitas', status: 'Passed', time: '6.2s', module: 'Feed & Busca' },
    { code: 'CT-09B', name: 'Filtragem dinâmica por termo de busca no Feed', status: 'Passed', time: '5.7s', module: 'Feed & Busca' },
    { code: 'CT-10', name: 'Filtragem por tags nutricionais (Sem Glúten)', status: 'Passed', time: '6.1s', module: 'Feed & Filtros' },
    { code: 'CT-11', name: 'Interatividade e balão emocional do Mascote Nano', status: 'Passed', time: '6.9s', module: 'UX & Mascote' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F2] text-[#0C0A09] pb-20 animate-page-enter">
      <AppHeader />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full space-y-8">
        
        {/* NAVEGAÇÃO & HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-[#FED74C] neo-border-sm p-1.5 rounded-lg text-[#0C0A09]">
                <FileText className="w-5 h-5" />
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display">
                Documentação & Qualidade de Software
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-[#787878] font-medium">
              Relatório de Testes Automatizados E2E com Playwright • TCC ETEC de Peruíbe
            </p>
          </div>

          <Link
            href="/feed"
            className="self-start sm:self-auto bg-white hover:bg-zinc-100 text-[#0C0A09] px-4 py-2 rounded-xl neo-border neo-shadow-sm font-display text-xs font-black flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar ao Feed</span>
          </Link>
        </div>

        {/* CARDS DE DESTAQUE */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white neo-border neo-shadow-sm rounded-2xl p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#DCFCE7] neo-border-sm flex items-center justify-center text-[#16A34A]">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#787878] uppercase">Taxa de Sucesso</p>
              <h3 className="text-2xl font-black text-[#0C0A09] font-display">100% Aprovado</h3>
              <p className="text-[11px] text-[#16A34A] font-bold">12/12 Testes Passed</p>
            </div>
          </div>

          <div className="bg-white neo-border neo-shadow-sm rounded-2xl p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#FEF3C7] neo-border-sm flex items-center justify-center text-[#D97706]">
              <Cpu className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#787878] uppercase">Ferramenta E2E</p>
              <h3 className="text-xl font-black text-[#0C0A09] font-display">Playwright</h3>
              <p className="text-[11px] text-[#787878] font-bold">Microsoft Test Runner</p>
            </div>
          </div>

          <div className="bg-white neo-border neo-shadow-sm rounded-2xl p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#E0F2FE] neo-border-sm flex items-center justify-center text-[#0284C7]">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#787878] uppercase">Tempo de Execução</p>
              <h3 className="text-2xl font-black text-[#0C0A09] font-display">36.4s</h3>
              <p className="text-[11px] text-[#0284C7] font-bold">Paralelismo 4 Workers</p>
            </div>
          </div>
        </div>

        {/* TABELA DE EXECUÇÃO DOS TESTES */}
        <section className="bg-white neo-border neo-shadow rounded-3xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between border-b pb-4">
            <div>
              <h2 className="text-lg font-black text-[#0C0A09] font-display">
                Suíte de Casos de Teste Executados
              </h2>
              <p className="text-xs text-[#787878]">
                Evidências colhidas da execução automatizada no navegador Chromium
              </p>
            </div>
            <span className="bg-[#16A34A] text-white px-3 py-1 rounded-full text-xs font-black">
              Status: All Green
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b-2 border-[#0C0A09] bg-[#FFF9F2]">
                  <th className="p-3 font-black">Código</th>
                  <th className="p-3 font-black">Cenário / Objetivo</th>
                  <th className="p-3 font-black">Módulo</th>
                  <th className="p-3 font-black">Resultado</th>
                  <th className="p-3 font-black">Tempo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {testResults.map((t) => (
                  <tr key={t.code} className="hover:bg-zinc-50 font-medium">
                    <td className="p-3 font-black text-[#F57820]">{t.code}</td>
                    <td className="p-3 font-bold text-[#0C0A09]">{t.name}</td>
                    <td className="p-3 text-[#787878]">{t.module}</td>
                    <td className="p-3">
                      <span className="inline-flex items-center gap-1 bg-[#DCFCE7] text-[#16A34A] px-2 py-0.5 rounded-md font-black text-[11px]">
                        ✓ {t.status}
                      </span>
                    </td>
                    <td className="p-3 font-mono text-[#0C0A09]">{t.time}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* INFORMAÇÕES SOBRE O RELATÓRIO ABNT */}
        <section className="bg-[#FED74C] neo-border neo-shadow-sm rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-2">
            <h3 className="text-xl font-black text-[#0C0A09] font-display">
              Relatório Completo nas Normas da ABNT
            </h3>
            <p className="text-xs sm:text-sm font-bold text-[#0C0A09]/80 max-w-xl">
              O relatório completo com Capa, Folha de Rosto, Pesquisa Comparativa, Matriz Técnica, Casos de Teste Detalhados e Referências NBR 6023 está salvo no projeto no diretório <code className="bg-white/80 px-2 py-0.5 rounded font-mono">docs/</code>.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3">
            <a
              href="https://playwright.dev"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white hover:bg-zinc-100 text-[#0C0A09] px-4 py-2.5 rounded-xl neo-border font-display text-xs font-black flex items-center gap-1.5"
            >
              <span>Playwright Docs</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </section>

      </main>
    </div>
  );
}
