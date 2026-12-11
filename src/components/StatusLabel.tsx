import { AlertCircle, AlertTriangle, CheckCircle2, Clock, Infinity as InfinityIcon } from 'lucide-react';
import { ExpirationInfo } from '../types';

interface StatusLabelProps {
  info: ExpirationInfo;
  showDate?: boolean;
}

export function StatusLabel({ info, showDate = false }: StatusLabelProps) {
  const iconClass = 'w-3.5 h-3.5 shrink-0';

  if (info.status === 'none') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52635B] dark:text-[#9CB0A6] tabular-nums">
        <InfinityIcon className={iconClass} aria-hidden="true" />
        <span>{info.label}</span>
      </span>
    );
  }

  if (info.status === 'expired') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-rose-300 tabular-nums">
        <AlertCircle className={iconClass} aria-hidden="true" />
        <span>{info.label}</span>
        {showDate && (
          <span className="text-[#6E7F77] dark:text-[#788D82] font-normal">
            · {info.formattedDate}
          </span>
        )}
      </span>
    );
  }

  if (info.status === 'urgent') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-300 tabular-nums">
        <AlertTriangle className={iconClass} aria-hidden="true" />
        <span>{info.label}</span>
        {showDate && (
          <span className="text-[#6E7F77] dark:text-[#788D82] font-normal">
            · {info.formattedDate}
          </span>
        )}
      </span>
    );
  }

  if (info.status === 'soon') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-200 tabular-nums">
        <Clock className={iconClass} aria-hidden="true" />
        <span>{info.label}</span>
        {showDate && (
          <span className="text-[#6E7F77] dark:text-[#788D82] font-normal">
            · {info.formattedDate}
          </span>
        )}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 tabular-nums">
      <CheckCircle2 className={iconClass} aria-hidden="true" />
      <span>{info.label}</span>
      {showDate && (
        <span className="text-[#6E7F77] dark:text-[#788D82] font-normal">
          · {info.formattedDate}
        </span>
      )}
    </span>
  );
}
