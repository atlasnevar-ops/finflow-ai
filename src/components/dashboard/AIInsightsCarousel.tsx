import React from "react";
import { AIInsight } from "../../types";
import { Sparkles, AlertTriangle, TrendingUp, Lightbulb, ArrowRight, RefreshCw } from "lucide-react";
import { formatMoney } from "../../lib/currencies";

interface AIInsightsCarouselProps {
  insights: AIInsight[];
  currency: string;
  onRefreshInsights: () => void;
  isLoading: boolean;
  onActionClick: (prompt: string) => void;
}

export const AIInsightsCarousel: React.FC<AIInsightsCarouselProps> = ({
  insights,
  currency,
  onRefreshInsights,
  isLoading,
  onActionClick,
}) => {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded-md bg-[#6366F1]/20 text-[#6366F1]">
            <Sparkles size={16} />
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            AI-Инсайты и Советы
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#00F2FE]/10 text-cyan-600 dark:text-[#00F2FE] border border-[#00F2FE]/30">
              Gemini
            </span>
          </h3>
        </div>

        <button
          onClick={onRefreshInsights}
          disabled={isLoading}
          className="text-xs text-slate-500 dark:text-white/50 hover:text-cyan-600 dark:hover:text-[#00F2FE] flex items-center gap-1 transition disabled:opacity-40 cursor-pointer"
        >
          <RefreshCw size={12} className={isLoading ? "animate-spin" : ""} />
          <span>{isLoading ? "Анализирую..." : "Обновить"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {insights.map((insight) => {
          const isWarning = insight.type === "warning";
          const isOpp = insight.type === "opportunity";

          const badgeColor = isWarning
            ? "bg-[#FF4B72]/15 text-[#FF4B72] border-[#FF4B72]/30"
            : isOpp
            ? "bg-[#10B981]/15 text-[#10B981] border-[#10B981]/30"
            : "bg-[#00F2FE]/15 text-cyan-700 dark:text-[#00F2FE] border-[#00F2FE]/30";

          const IconComponent = isWarning ? AlertTriangle : isOpp ? TrendingUp : Lightbulb;

          return (
            <div
              key={insight.id}
              className="p-4 rounded-2xl glass-card hover:border-[#00F2FE]/40 transition-all flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 ${badgeColor}`}>
                    <IconComponent size={10} />
                    {insight.tag}
                  </span>

                  {insight.impactAmount > 0 && (
                    <span className="text-[11px] font-mono font-semibold text-slate-600 dark:text-white/70">
                      ±{formatMoney(insight.impactAmount, currency, false)}
                    </span>
                  )}
                </div>

                <h4 className="text-xs font-bold text-slate-900 dark:text-white mb-1 leading-snug group-hover:text-cyan-600 dark:group-hover:text-[#00F2FE] transition-colors">
                  {insight.title}
                </h4>

                <p className="text-[11px] text-slate-600 dark:text-white/60 leading-relaxed">
                  {insight.description}
                </p>
              </div>

              <button
                onClick={() => onActionClick(insight.actionPrompt)}
                className="mt-3 pt-2.5 border-t border-slate-200/80 dark:border-white/5 text-[11px] font-semibold text-cyan-600 dark:text-[#00F2FE] flex items-center justify-between hover:underline group-hover:translate-x-0.5 transition-transform cursor-pointer"
              >
                <span>{insight.actionPrompt}</span>
                <ArrowRight size={12} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
