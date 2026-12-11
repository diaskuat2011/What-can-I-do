import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Plus,
  Search,
  Wrench,
} from 'lucide-react';
import { DiyCategory, DiyMatchResult } from '../types';

interface DiyViewProps {
  diyMatches: DiyMatchResult[];
  onSelectDiy: (match: DiyMatchResult) => void;
  onAddDiyMaterial: () => void;
}

type ReadinessFilter = 'all' | 'ready' | 'almost';

const DIY_CATEGORIES: DiyCategory[] = [
  'Органайзеры',
  'Эко-уборка',
  'Уют и декор',
  'Ремонт и быт',
  'Сад и растения',
];

export function DiyView({
  diyMatches,
  onSelectDiy,
  onAddDiyMaterial,
}: DiyViewProps) {
  const [search, setSearch] = useState('');
  const [readiness, setReadiness] = useState<ReadinessFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<'Все' | DiyCategory>('Все');

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return diyMatches.filter((match) => {
      const { project, isReadyToMake, missingMaterials } = match;
      if (readiness === 'ready' && !isReadyToMake) return false;
      if (
        readiness === 'almost' &&
        (isReadyToMake || missingMaterials.length > 2)
      ) {
        return false;
      }
      if (categoryFilter !== 'Все' && project.category !== categoryFilter) {
        return false;
      }
      if (query) {
        const matchesTitle = project.title.toLowerCase().includes(query);
        const matchesDesc = project.description.toLowerCase().includes(query);
        const matchesMat = project.materials.some((m) =>
          m.name.toLowerCase().includes(query)
        );
        if (!matchesTitle && !matchesDesc && !matchesMat) return false;
      }
      return true;
    });
  }, [diyMatches, search, readiness, categoryFilter]);

  const readyCount = diyMatches.filter((m) => m.isReadyToMake).length;
  const almostCount = diyMatches.filter(
    (m) => !m.isReadyToMake && m.missingMaterials.length <= 2
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#16201C] dark:text-[#ECF2EE]">
            Самоделки из подручных средств
          </h1>
          <p className="mt-1 text-sm text-[#52635B] dark:text-[#9CB0A6]">
            Полезные бытовые лайфхаки, органайзеры и эко-средства из предметов и материалов, которые уже есть у вас дома.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-sm text-[#52635B] dark:text-[#9CB0A6] tabular-nums hidden sm:block">
            <span className="font-semibold text-emerald-700 dark:text-emerald-300">
              {readyCount}
            </span>{' '}
            можно сделать сейчас
          </div>
          <button
            type="button"
            onClick={onAddDiyMaterial}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Добавить материал
          </button>
        </div>
      </div>

      {/* Панель фильтров */}
      <div className="rounded-xl bg-[#F7FAF7] dark:bg-[#121B18] border border-[#D5E0D7] dark:border-[#24342E] p-4 space-y-4">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#6E7F77] dark:text-[#788D82] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск самоделок или материалов (например: банка, картон, сода)..."
              aria-label="Поиск самоделок"
              className="w-full pl-10 pr-4 py-2 text-sm rounded-lg border border-[#D5E0D7] dark:border-[#2A3B34] bg-[#EEF2EE] dark:bg-[#0E1613] text-[#16201C] dark:text-[#ECF2EE] placeholder:text-[#6E7F77] dark:placeholder:text-[#687B72] focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#E5ECE6] dark:bg-[#182420] rounded-lg overflow-x-auto">
            {(
              [
                { id: 'all', label: `Все (${diyMatches.length})` },
                { id: 'ready', label: `Готово (${readyCount})` },
                { id: 'almost', label: `Почти готово (${almostCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setReadiness(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  readiness === tab.id
                    ? 'bg-[#F7FAF7] dark:bg-[#24342E] text-[#16201C] dark:text-[#ECF2EE] shadow-sm'
                    : 'text-[#52635B] dark:text-[#9CB0A6] hover:text-[#16201C] dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {(['Все', ...DIY_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                categoryFilter === cat
                  ? 'bg-emerald-700 dark:bg-emerald-600 text-white'
                  : 'bg-[#E5ECE6] dark:bg-[#182420] text-[#52635B] dark:text-[#9CB0A6] hover:text-[#16201C] dark:hover:text-white'
              }`}
            >
              {cat === 'Все' ? 'Все направления' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Сетка проектов */}
      {filtered.length === 0 ? (
        <div className="rounded-xl bg-[#F7FAF7] dark:bg-[#121B18] border border-[#D5E0D7] dark:border-[#24342E] p-12 text-center">
          <h2 className="text-base font-semibold text-[#16201C] dark:text-[#ECF2EE]">
            Подходящие идеи не найдены
          </h2>
          <p className="mt-1 text-sm text-[#52635B] dark:text-[#9CB0A6]">
            Попробуйте изменить запрос или добавить имеющиеся дома материалы в запасы.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setReadiness('all');
              setCategoryFilter('Все');
            }}
            className="mt-4 px-4 py-2 text-xs font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 rounded-lg hover:bg-emerald-500/25 transition-colors"
          >
            Сбросить фильтры
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((match) => {
            const {
              project,
              matchedMaterials,
              missingMaterials,
              matchPercentage,
              isReadyToMake,
            } = match;

            return (
              <article
                key={project.id}
                className="flex flex-col justify-between rounded-xl bg-[#F7FAF7] dark:bg-[#121B18] border border-[#D5E0D7] dark:border-[#24342E] p-5 hover:border-emerald-500/50 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#52635B] dark:text-[#9CB0A6]">
                    <div className="flex items-center gap-1.5 truncate">
                      <span>{project.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        {project.durationMinutes} мин
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                        {project.difficulty}
                      </span>
                    </div>

                    {isReadyToMake ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Всё есть
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-[#52635B] dark:text-[#9CB0A6] tabular-nums whitespace-nowrap shrink-0">
                        {matchPercentage}%
                      </span>
                    )}
                  </div>

                  <h2 className="mt-2.5 text-lg font-semibold text-[#16201C] dark:text-[#ECF2EE] leading-snug">
                    {project.title}
                  </h2>

                  <p className="mt-1.5 text-sm text-[#52635B] dark:text-[#9CB0A6] line-clamp-2 leading-relaxed">
                    {project.description}
                  </p>

                  <div className="mt-4 space-y-2">
                    <div className="h-1.5 w-full rounded-full bg-[#D5E0D7] dark:bg-[#24342E] overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-300"
                        style={{ width: `${matchPercentage}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#52635B] dark:text-[#9CB0A6] tabular-nums">
                      <span>
                        Есть {matchedMaterials.length} из {project.materials.length}{' '}
                        материалов
                      </span>
                    </div>
                  </div>

                  {missingMaterials.length > 0 && (
                    <p className="mt-3 text-xs text-[#52635B] dark:text-[#9CB0A6] leading-relaxed">
                      <span className="font-medium text-[#16201C] dark:text-[#D5E3DC]">
                        Понадобится:{' '}
                      </span>
                      {missingMaterials.map((m) => m.name).join(', ')}
                    </p>
                  )}
                </div>

                <div className="mt-5 pt-4 border-t border-[#D5E0D7] dark:border-[#24342E]">
                  <button
                    type="button"
                    onClick={() => onSelectDiy(match)}
                    className="w-full px-4 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Открыть инструкцию
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
