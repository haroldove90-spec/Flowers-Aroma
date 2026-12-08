import React, { useMemo, useState } from 'react';
import {
  Download,
  Search,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  X,
  BookOpen,
} from 'lucide-react';
import { AromaFlowersLogo } from '../common/AromaFlowersLogo';
import { useGreenhouse } from '../../context/GreenhouseContext';
import { getUserRoleDisplayInfo, hasFullAccess } from '../../types/greenhouse';
import {
  exportClientUpdateGuidePdf,
  exportAdminNewModulesGuidePdf,
} from '../../utils/exportReports';
import { MANUAL_CHAPTERS, MANUAL_FAQS, MANUAL_META, ManualChapter } from './manualData';
import { generateUserManualPdf } from './manualPdfGenerator';

export const UserManualView: React.FC = () => {
  const { currentUser, activeRole, canAccessModule } = useGreenhouse();
  const [selectedChapterId, setSelectedChapterId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);

  const isAdmin = hasFullAccess(currentUser) || activeRole === 'admin';
  const roleInfo = getUserRoleDisplayInfo(currentUser);

  const allowedChapters = useMemo<ManualChapter[]>(() => {
    if (isAdmin) return MANUAL_CHAPTERS;

    const allowedIds = new Set<string>(['introduccion', 'faq-soporte']);
    if (activeRole === 'pos' || canAccessModule('pos_caja')) {
      allowedIds.add('pos');
    }
    if (
      activeRole === 'pos' ||
      activeRole === 'ventas' ||
      canAccessModule('ventas_operacion') ||
      canAccessModule('resumen_ventas')
    ) {
      allowedIds.add('ventas-cobranza');
    }
    if (
      activeRole === 'bitacora' ||
      canAccessModule('bitacora') ||
      canAccessModule('aplicaciones_foliares')
    ) {
      allowedIds.add('produccion-campo');
    }
    if (
      canAccessModule('admin_insumos') ||
      canAccessModule('admin_lista_precios') ||
      canAccessModule('admin_pagos') ||
      canAccessModule('admin_proveedores') ||
      canAccessModule('admin_costos')
    ) {
      allowedIds.add('administracion-finanzas');
    }

    return MANUAL_CHAPTERS.filter((ch) => allowedIds.has(ch.id));
  }, [isAdmin, activeRole, canAccessModule]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredChapters = useMemo<ManualChapter[]>(() => {
    const base =
      selectedChapterId === 'all'
        ? allowedChapters
        : allowedChapters.filter((ch) => ch.id === selectedChapterId);

    if (!normalizedQuery) return base;

    return base
      .map((ch) => {
        const chapterMatches =
          ch.title.toLowerCase().includes(normalizedQuery) ||
          ch.subtitle.toLowerCase().includes(normalizedQuery) ||
          ch.summary.toLowerCase().includes(normalizedQuery);

        if (ch.id === 'faq-soporte') {
          const anyFaqMatch = MANUAL_FAQS.some(
            (f) =>
              f.question.toLowerCase().includes(normalizedQuery) ||
              f.answer.toLowerCase().includes(normalizedQuery) ||
              f.category.toLowerCase().includes(normalizedQuery)
          );
          return chapterMatches || anyFaqMatch ? ch : null;
        }

        if (chapterMatches) return ch;

        const matchedSubs = ch.subsections.filter((sub) => {
          const textBlob = [
            sub.title,
            ...sub.paragraphs,
            ...(sub.bullets || []),
            ...(sub.steps || []).flatMap((s) => [s.title, s.detail]),
            ...(sub.table ? [sub.table.caption || '', ...sub.table.headers, ...sub.table.rows.flat()] : []),
            sub.note ? `${sub.note.title} ${sub.note.body}` : '',
          ]
            .join(' ')
            .toLowerCase();
          return textBlob.includes(normalizedQuery);
        });

        if (matchedSubs.length === 0) return null;
        return { ...ch, subsections: matchedSubs };
      })
      .filter((item): item is ManualChapter => item !== null);
  }, [selectedChapterId, normalizedQuery, allowedChapters]);

  const filteredFaqs = useMemo(() => {
    if (!normalizedQuery) return MANUAL_FAQS;
    return MANUAL_FAQS.filter(
      (f) =>
        f.question.toLowerCase().includes(normalizedQuery) ||
        f.answer.toLowerCase().includes(normalizedQuery) ||
        f.category.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const currentChapterIndex =
    selectedChapterId === 'all'
      ? -1
      : allowedChapters.findIndex((c) => c.id === selectedChapterId);

  const handleDownloadPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    setExportFeedback(null);
    try {
      await generateUserManualPdf();
      setExportFeedback('Manual en PDF generado y descargado correctamente.');
      window.setTimeout(() => setExportFeedback(null), 5000);
    } catch {
      setExportFeedback('No se pudo generar el PDF. Intente nuevamente.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleSelectChapter = (chapterId: string) => {
    setSelectedChapterId(chapterId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Institutional Cover Masthead */}
      <section className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
        <div className="h-1.5 bg-[#5C1125] w-full" />

        <div className="p-6 sm:p-8 lg:p-10">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="flex flex-col sm:flex-row sm:items-center gap-6">
              <div className="shrink-0">
                <AromaFlowersLogo size="lg" alt="Logotipo oficial Aroma Flower" />
              </div>

              <div className="space-y-2.5 max-w-2xl">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium tracking-wider uppercase text-[#535B28]">
                  <span>Documentación Oficial</span>
                  <span aria-hidden="true">·</span>
                  <span>{MANUAL_META.edition}</span>
                  <span aria-hidden="true">·</span>
                  <span>{MANUAL_META.version}</span>
                </div>

                <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#5C1125] tracking-tight leading-tight text-balance">
                  {MANUAL_META.documentTitle}
                </h1>

                <p className="text-sm sm:text-base text-stone-600 leading-relaxed max-w-prose">
                  Guía completa de operación, roles, punto de venta, trazabilidad agronómica, gestión administrativa y
                  arquitectura técnica del sistema {MANUAL_META.brand}.
                </p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs text-stone-500">
                  <span>{MANUAL_META.brand} — {MANUAL_META.tagline}</span>
                  <span aria-hidden="true">·</span>
                  <span>{MANUAL_META.scope}</span>
                </div>
              </div>
            </div>

            {/* Primary Actions (Admin gets complete manual + client guide PDF) */}
            <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
              {isAdmin ? (
                <>
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    disabled={isExportingPdf}
                    className="inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-[#5C1125] hover:bg-[#3f0918] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Download className="w-4 h-4 text-[#C3A25D]" />
                    <span>{isExportingPdf ? 'Generando PDF...' : 'Descargar PDF Completo'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportAdminNewModulesGuidePdf();
                      setExportFeedback('Guía de Gastos, Almacén General y Producción Global (PDF) descargada.');
                      window.setTimeout(() => setExportFeedback(null), 5000);
                    }}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#535B28] hover:bg-[#3f461e] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5 text-[#C3A25D]" />
                    <span>Guía Gastos, Almacén y Producción (PDF)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportClientUpdateGuidePdf();
                      setExportFeedback('Guía de Roles, Pagos y Alta de Empleados (PDF) descargada.');
                      window.setTimeout(() => setExportFeedback(null), 5000);
                    }}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#FAF8F5] hover:bg-[#f2ebd9] border border-[#C3A25D]/60 text-[#5C1125] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5 text-[#535B28]" />
                    <span>Guía Roles y Alta de Empleados (PDF)</span>
                  </button>
                  <span className="text-xs text-stone-500">
                    Formato Carta con portada, logotipo e índice
                  </span>
                </>
              ) : (
                <div className="px-4 py-2.5 rounded-xl bg-[#FAF8F5] border border-stone-200 text-xs text-stone-700">
                  <span className="font-bold text-[#5C1125] block">{roleInfo.label}</span>
                  <span>Mostrando solo las guías correspondientes a tus módulos.</span>
                </div>
              )}
            </div>
          </div>

          {exportFeedback && (
            <div className="mt-5 px-4 py-2.5 rounded-xl bg-[#f7f8f2] border border-[#dce4bf] text-xs font-medium text-[#535B28] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{exportFeedback}</span>
            </div>
          )}

          {/* Institutional Metrics Strip */}
          <div className="mt-8 pt-6 border-t border-stone-200 grid grid-cols-2 sm:grid-cols-4 gap-6">
            <div>
              <p className="text-2xl font-semibold text-[#5C1125] tabular-nums">{MANUAL_META.modulesCount}</p>
              <p className="text-xs text-stone-500 mt-0.5">Módulos integrados</p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-[#5C1125] tabular-nums">{MANUAL_META.rolesCount}</p>
              <p className="text-xs text-stone-500 mt-0.5">Roles operativos base</p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-[#5C1125] tabular-nums">{MANUAL_META.varietiesCount}</p>
              <p className="text-xs text-stone-500 mt-0.5">Variedades estandarizadas</p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-[#5C1125] tabular-nums">{MANUAL_META.cloudTablesCount}</p>
              <p className="text-xs text-stone-500 mt-0.5">Tablas sincronizadas en nube</p>
            </div>
          </div>
        </div>
      </section>

      {/* Search & Mobile Chapter Selector Toolbar */}
      <section className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar en el manual (ej. POS, Excel, nómina, croquis, offline, ticket 80 mm, Supabase)..."
            className="w-full pl-10 pr-10 py-2.5 bg-white border border-stone-200 rounded-xl text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#5C1125]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Mobile / Tablet Chapter Dropdown */}
        <div className="lg:hidden">
          <label htmlFor="manual-chapter-select" className="sr-only">
            Seleccionar capítulo del manual
          </label>
          <select
            id="manual-chapter-select"
            value={selectedChapterId}
            onChange={(e) => handleSelectChapter(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-white border border-stone-200 rounded-xl text-sm font-medium text-stone-800 focus:outline-none focus:border-[#5C1125]"
          >
            <option value="all">
              Ver todos mis capítulos ({allowedChapters.length})
            </option>
            {allowedChapters.map((ch) => (
              <option key={ch.id} value={ch.id}>
                {ch.number}. {ch.shortTitle}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Two-Column Asymmetric Reading Layout (Index Sidebar + Editorial Body) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sticky Chapter Index (Desktop) */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-20">
          <nav aria-label="Índice del manual" className="bg-white border border-stone-200 rounded-2xl p-4 space-y-1">
            <div className="px-2.5 pb-2.5 mb-2 border-b border-stone-200 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#5C1125]" />
              <span className="text-xs font-semibold uppercase tracking-wider text-stone-700">
                Índice General
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleSelectChapter('all')}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                selectedChapterId === 'all'
                  ? 'bg-[#5C1125] text-white'
                  : 'text-stone-700 hover:bg-[#FAF8F5] hover:text-[#5C1125]'
              }`}
            >
              {isAdmin
                ? 'Documento completo (01–10)'
                : `Ver todas mis guías (${allowedChapters.length})`}
            </button>

            {allowedChapters.map((ch) => {
              const isActive = selectedChapterId === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => handleSelectChapter(ch.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors flex items-baseline gap-2.5 cursor-pointer ${
                    isActive
                      ? 'bg-[#fbf2f4] text-[#5C1125] font-semibold'
                      : 'text-stone-600 hover:bg-[#FAF8F5] hover:text-stone-900'
                  }`}
                >
                  <span
                    className={`font-mono text-[11px] tabular-nums shrink-0 ${
                      isActive ? 'text-[#5C1125] font-bold' : 'text-stone-400'
                    }`}
                  >
                    {ch.number}
                  </span>
                  <span className="truncate">{ch.shortTitle}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Editorial Reading Column */}
        <div className="lg:col-span-9 space-y-10">
          {filteredChapters.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center space-y-3">
              <p className="font-serif text-xl text-stone-800">No se encontraron coincidencias</p>
              <p className="text-sm text-stone-500">
                No hay secciones del manual que coincidan con “{searchQuery}”. Pruebe con otro término o muestre todos
                los capítulos.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedChapterId('all');
                }}
                className="px-4 py-2 rounded-lg bg-[#5C1125] text-white text-xs font-semibold hover:bg-[#3f0918] transition-colors cursor-pointer"
              >
                Restablecer vista
              </button>
            </div>
          ) : (
            filteredChapters.map((chapter) => (
              <article
                key={chapter.id}
                className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 lg:p-10 space-y-8"
              >
                {/* Chapter Opener */}
                <header className="pb-6 border-b border-stone-200 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#535B28]">
                    <span className="font-mono tabular-nums">Capítulo {chapter.number}</span>
                    <span aria-hidden="true">·</span>
                    <span>{MANUAL_META.brand}</span>
                  </div>

                  <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#5C1125] leading-snug text-balance">
                    {chapter.title}
                  </h2>

                  <p className="text-sm font-medium text-stone-500">{chapter.subtitle}</p>
                  <p className="text-sm sm:text-[15px] text-stone-700 leading-relaxed max-w-prose pt-1">
                    {chapter.summary}
                  </p>
                </header>

                {/* Subsections */}
                {chapter.subsections.length > 0 && (
                  <div className="space-y-9">
                    {chapter.subsections.map((sub) => (
                      <section key={sub.id} className="space-y-4">
                        <h3 className="text-lg font-semibold text-stone-900 tracking-tight">
                          {sub.title}
                        </h3>

                        <div className="space-y-3 max-w-prose">
                          {sub.paragraphs.map((paragraph, idx) => (
                            <p key={idx} className="text-sm sm:text-[15px] text-stone-700 leading-7">
                              {paragraph}
                            </p>
                          ))}
                        </div>

                        {/* Clean Editorial Bullets */}
                        {sub.bullets && sub.bullets.length > 0 && (
                          <ul className="space-y-2.5 max-w-prose pt-1">
                            {sub.bullets.map((item, idx) => (
                              <li key={idx} className="flex items-start gap-3 text-sm sm:text-[15px] text-stone-700 leading-relaxed">
                                <span
                                  aria-hidden="true"
                                  className="mt-2.5 w-1.5 h-1.5 rounded-full bg-[#C3A25D] shrink-0"
                                />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        {/* Step-by-Step Procedure */}
                        {sub.steps && sub.steps.length > 0 && (
                          <ol className="divide-y divide-stone-200 border-y border-stone-200">
                            {sub.steps.map((st, idx) => (
                              <li key={idx} className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4">
                                <div className="sm:col-span-2 text-xs font-semibold uppercase tracking-wider text-[#5C1125] pt-0.5 tabular-nums">
                                  {st.step}
                                </div>
                                <div className="sm:col-span-10 space-y-1">
                                  <p className="text-sm font-semibold text-stone-900">{st.title}</p>
                                  <p className="text-sm text-stone-600 leading-relaxed">{st.detail}</p>
                                </div>
                              </li>
                            ))}
                          </ol>
                        )}

                        {/* Structured Reference Table */}
                        {sub.table && (
                          <div className="pt-2 space-y-2">
                            {sub.table.caption && (
                              <p className="text-xs italic text-stone-500">{sub.table.caption}</p>
                            )}
                            <div className="overflow-x-auto border border-stone-200 rounded-xl">
                              <table className="w-full text-left border-collapse text-sm">
                                <thead>
                                  <tr className="bg-[#FAF8F5] border-b border-stone-200">
                                    {sub.table.headers.map((header, hIdx) => (
                                      <th
                                        key={hIdx}
                                        className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#5C1125]"
                                      >
                                        {header}
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-stone-200">
                                  {sub.table.rows.map((row, rIdx) => (
                                    <tr key={rIdx} className="hover:bg-[#FAF8F5]/60 transition-colors">
                                      {row.map((cell, cIdx) => (
                                        <td
                                          key={cIdx}
                                          className={`px-4 py-3 align-top leading-relaxed ${
                                            cIdx === 0
                                              ? 'font-semibold text-stone-900 whitespace-normal sm:w-52'
                                              : 'text-stone-700'
                                          }`}
                                        >
                                          {cell}
                                        </td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}

                        {/* Institutional Note (hairline bordered, zero thick left bar) */}
                        {sub.note && (
                          <div className="p-4 sm:p-5 rounded-xl bg-[#fcfaf4] border border-[#efe1c2] space-y-1">
                            <p className="text-xs font-semibold uppercase tracking-wider text-[#5C1125]">
                              {sub.note.title}
                            </p>
                            <p className="text-sm text-stone-700 leading-relaxed">{sub.note.body}</p>
                          </div>
                        )}
                      </section>
                    ))}
                  </div>
                )}

                {/* Chapter 10 Interactive FAQ Accordion */}
                {chapter.id === 'faq-soporte' && (
                  <div className="divide-y divide-stone-200 border-y border-stone-200">
                    {filteredFaqs.map((faq, idx) => {
                      const isOpen = openFaqIndex === idx || Boolean(normalizedQuery);
                      return (
                        <div key={idx} className="py-4">
                          <button
                            type="button"
                            onClick={() => setOpenFaqIndex(isOpen && !normalizedQuery ? null : idx)}
                            aria-expanded={isOpen}
                            className="w-full flex items-start justify-between gap-4 text-left cursor-pointer group"
                          >
                            <div className="space-y-1">
                              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#535B28]">
                                {faq.category}
                              </span>
                              <span className="block text-sm sm:text-base font-semibold text-stone-900 group-hover:text-[#5C1125] transition-colors">
                                {faq.question}
                              </span>
                            </div>
                            <ChevronDown
                              className={`w-4 h-4 text-stone-400 shrink-0 mt-1 transition-transform duration-200 ${
                                isOpen ? 'rotate-180 text-[#5C1125]' : ''
                              }`}
                            />
                          </button>
                          {isOpen && (
                            <p className="mt-3 text-sm text-stone-700 leading-relaxed max-w-prose">
                              {faq.answer}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            ))
          )}

          {/* Chapter-to-Chapter Reading Navigation when viewing a single chapter */}
          {selectedChapterId !== 'all' && currentChapterIndex !== -1 && (
            <div className="flex items-center justify-between gap-4 pt-2">
              {currentChapterIndex > 0 ? (
                <button
                  type="button"
                  onClick={() => handleSelectChapter(allowedChapters[currentChapterIndex - 1].id)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-stone-200 hover:border-[#5C1125] text-xs font-semibold text-stone-700 hover:text-[#5C1125] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>
                    {allowedChapters[currentChapterIndex - 1].number}.{' '}
                    {allowedChapters[currentChapterIndex - 1].shortTitle}
                  </span>
                </button>
              ) : (
                <div />
              )}

              {currentChapterIndex < allowedChapters.length - 1 ? (
                <button
                  type="button"
                  onClick={() => handleSelectChapter(allowedChapters[currentChapterIndex + 1].id)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-stone-200 hover:border-[#5C1125] text-xs font-semibold text-stone-700 hover:text-[#5C1125] transition-colors cursor-pointer"
                >
                  <span>
                    {allowedChapters[currentChapterIndex + 1].number}.{' '}
                    {allowedChapters[currentChapterIndex + 1].shortTitle}
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSelectChapter('all')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-stone-200 hover:border-[#5C1125] text-xs font-semibold text-stone-700 hover:text-[#5C1125] transition-colors cursor-pointer"
                >
                  <span>Ver mis capítulos</span>
                </button>
              )}
            </div>
          )}

          {/* Quiet Institutional Colophon Footer */}
          <footer className="pt-4 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-stone-500">
            <span>
              {MANUAL_META.brand} — {MANUAL_META.tagline} · {MANUAL_META.edition}
            </span>
            <span>{MANUAL_META.scope}</span>
          </footer>
        </div>
      </div>
    </div>
  );
};
