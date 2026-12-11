import React from 'react';
import { useLang } from '../i18n';

export type StageFailureReason = 'unsupported' | 'context-lost' | 'assets' | 'crash';

interface StageFallbackProps {
  reason: StageFailureReason;
  onRetry?: () => void;
  onViewText: () => void;
}

/**
 * Readable stand-in for the 3D stage when it cannot run.
 *
 * Before this existed, a missing WebGL2 context left the visitor staring at the
 * loading overlay forever (progress stuck at 15%) with nothing to click.
 * The card sits below the header and above the dock so every other entry point
 * (About / Projects / Skills / Contact) keeps working.
 */
export const StageFallback: React.FC<StageFallbackProps> = ({ reason, onRetry, onViewText }) => {
  const { pick } = useLang();

  const copy = {
    unsupported: {
      title: pick('当前浏览器未启用 WebGL2', 'WebGL2 is unavailable', 'WebGL2 no está disponible', 'WebGL2 ist nicht verfügbar', 'WebGL2 n’est pas disponible', 'WebGL2 غير متاح'),
      desc: pick(
        '3D 展台需要 WebGL2 才能渲染。你的浏览器或显卡驱动没有提供该能力，这里已切换为文字模式，个人介绍、项目与联系方式仍然完整可用。',
        'The 3D stage needs WebGL2 to render. Your browser or GPU driver did not provide it, so the stage switched to a text-only mode — profile, projects and contact stay fully accessible.',
        'El escenario 3D necesita WebGL2 para renderizar. Tu navegador o controlador gráfico no lo ofrece, así que se cambió al modo de solo texto: el perfil, los proyectos y el contacto siguen disponibles.',
        'Die 3D-Bühne braucht WebGL2 zum Rendern. Dein Browser oder Grafiktreiber stellt es nicht bereit, daher wurde auf den Textmodus umgeschaltet — Profil, Projekte und Kontakt bleiben vollständig nutzbar.',
        'La scène 3D a besoin de WebGL2 pour s’afficher. Votre navigateur ou pilote graphique ne le fournit pas, le mode texte a donc été activé : profil, projets et contact restent accessibles.',
        'تحتاج المنصة ثلاثية الأبعاد إلى WebGL2 للعرض. لم يوفّره متصفحك أو تعريف بطاقة الرسوميات، لذا تم التبديل إلى وضع النص: الملف والمشاريع والتواصل تبقى متاحة بالكامل.'
      ),
      hint: pick(
        '建议在 Chrome / Edge / Safari 中开启硬件加速后重新加载。',
        'Try enabling hardware acceleration in Chrome / Edge / Safari, then reload.',
        'Prueba a activar la aceleración por hardware en Chrome / Edge / Safari y vuelve a cargar.',
        'Aktiviere die Hardware-Beschleunigung in Chrome / Edge / Safari und lade die Seite neu.',
        'Activez l’accélération matérielle dans Chrome / Edge / Safari, puis rechargez.',
        'فعّل تسريع العتاد في Chrome / Edge / Safari ثم أعد تحميل الصفحة.'
      ),
    },
    'context-lost': {
      title: pick('3D 展台已暂停', 'The 3D stage is paused', 'El escenario 3D está en pausa', '3D-Bühne pausiert', 'Scène 3D en pause', 'تم إيقاف المنصة ثلاثية الأبعاد'),
      desc: pick(
        '显卡上下文丢失，常见于切换独立显卡、系统休眠唤醒或显存不足。展台已安全退出，其余内容不受影响。',
        'The GPU context was lost — usually after switching GPUs, waking from sleep, or running out of video memory. The stage exited safely; everything else is intact.',
        'Se perdió el contexto de la GPU, algo habitual al cambiar de tarjeta gráfica, despertar del reposo o quedarse sin memoria de video. El escenario se cerró de forma segura; el resto sigue intacto.',
        'Der GPU-Kontext ging verloren — meist nach einem Grafikwechsel, Aufwachen aus dem Standby oder zu wenig Videospeicher. Die Bühne wurde sauber beendet, alles andere bleibt intakt.',
        'Le contexte GPU a été perdu — souvent après un changement de carte graphique, une sortie de veille ou un manque de mémoire vidéo. La scène s’est fermée proprement, le reste est intact.',
        'فُقد سياق بطاقة الرسوميات، وغالبًا يحدث ذلك عند تبديل البطاقة أو الاستيقاظ من السكون أو نقص ذاكرة الفيديو. أُغلقت المنصة بأمان، وبقي المحتوى الآخر سليمًا.'
      ),
      hint: pick(
        '重新加载展台即可恢复。',
        'Reloading the stage restores it.',
        'Vuelve a cargar el escenario para restaurarlo.',
        'Ein Neuladen der Bühne stellt sie wieder her.',
        'Rechargez la scène pour la restaurer.',
        'أعد تحميل المنصة لاستعادتها.'
      ),
    },
    assets: {
      title: pick('3D 角色资源未能加载', 'The 3D character failed to load', 'No se pudo cargar el personaje 3D', 'Das 3D-Modell konnte nicht geladen werden', 'Le personnage 3D n’a pas pu être chargé', 'تعذّر تحميل الشخصية ثلاثية الأبعاد'),
      desc: pick(
        '主角模型没有取到（可能被网络拦截、CDN 不可达或部署产物缺失）。展台已降级为文字模式，所有介绍、项目与联系方式仍可正常浏览。',
        'The protagonist model could not be fetched — blocked network, unreachable CDN, or a missing deploy artifact. The stage degraded to text mode; profile, projects and contact remain available.',
        'No se pudo obtener el modelo del protagonista: puede que la red lo bloquee, que la CDN no esté accesible o que falte un archivo del despliegue. El escenario pasó al modo de texto; el perfil, los proyectos y el contacto siguen disponibles.',
        'Das Hauptmodell konnte nicht geladen werden — blockiertes Netzwerk, nicht erreichbares CDN oder ein fehlendes Deploy-Artefakt. Die Bühne wurde auf den Textmodus reduziert; Profil, Projekte und Kontakt bleiben verfügbar.',
        'Le modèle principal n’a pas pu être récupéré — réseau bloqué, CDN inaccessible ou fichier de déploiement manquant. La scène est passée en mode texte ; profil, projets et contact restent disponibles.',
        'تعذّر جلب نموذج الشخصية الرئيسية — قد تكون الشبكة حاجبة أو شبكة CDN غير متاحة أو ملف النشر مفقودًا. انتقلت المنصة إلى وضع النص؛ ويبقى الملف والمشاريع والتواصل متاحة.'
      ),
      hint: pick(
        '检查网络后点击「重新加载展台」即可恢复。',
        'Check your network, then reload the stage.',
        'Revisa la red y vuelve a cargar el escenario.',
        'Prüfe dein Netzwerk und lade die Bühne neu.',
        'Vérifiez votre réseau, puis rechargez la scène.',
        'تحقّق من الشبكة ثم أعد تحميل المنصة.'
      ),
    },
    crash: {
      title: pick('3D 展台遇到异常', 'The 3D stage hit an error', 'El escenario 3D encontró un error', 'Die 3D-Bühne ist auf einen Fehler gestoßen', 'La scène 3D a rencontré une erreur', 'واجهت المنصة ثلاثية الأبعاد خطأً'),
      desc: pick(
        '渲染过程抛出了未预期的错误，已为你降级到文字模式，避免整页白屏。',
        'The renderer threw an unexpected error. We degraded to text mode instead of leaving a blank page.',
        'El renderizador lanzó un error inesperado. Se cambió al modo de texto para evitar una página en blanco.',
        'Der Renderer hat einen unerwarteten Fehler geworfen. Statt einer leeren Seite wurde auf den Textmodus umgeschaltet.',
        'Le moteur de rendu a levé une erreur inattendue. Le mode texte a été activé pour éviter une page blanche.',
        'أطلق محرك العرض خطأً غير متوقع. تم التبديل إلى وضع النص بدلًا من ترك الصفحة فارغة.'
      ),
      hint: pick(
        '可以尝试重新加载；若反复出现，请把浏览器版本反馈给我。',
        'Try reloading — if it keeps happening, tell me your browser version.',
        'Prueba a recargar; si vuelve a ocurrir, indícame la versión de tu navegador.',
        'Versuche ein Neuladen; tritt es weiter auf, nenne mir bitte deine Browserversion.',
        'Essayez de recharger ; si cela se répète, indiquez-moi votre version de navigateur.',
        'جرّب إعادة التحميل؛ وإذا تكرر الخطأ فأخبرني بإصدار متصفحك.'
      ),
    },
  }[reason];

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center px-5 pb-32 pt-24 pointer-events-none">
      <div className="glass-modal rounded-[26px] p-6 sm:p-7 w-full max-w-[420px] pointer-events-auto">
        <div className="flex items-center gap-3 mb-3">
          <span className="text-2xl" aria-hidden="true">🛰️</span>
          <h2 className="text-base sm:text-lg font-semibold text-slate-800 dark:text-slate-100">{copy.title}</h2>
        </div>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{copy.desc}</p>
        <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 mt-3">{copy.hint}</p>
        <div className="flex flex-wrap gap-2.5 mt-5">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="px-4 py-2 rounded-full text-sm font-medium bg-sky-500 text-white hover:bg-sky-600 transition-colors"
            >
              {pick('重新加载展台', 'Reload the stage', 'Recargar el escenario', 'Bühne neu laden', 'Recharger la scène', 'إعادة تحميل المنصة')}
            </button>
          )}
          <button
            type="button"
            onClick={onViewText}
            className="px-4 py-2 rounded-full text-sm font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors dark:bg-slate-700/70 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            {pick('查看文字介绍', 'Read the text version', 'Leer la versión de texto', 'Textversion lesen', 'Lire la version texte', 'قراءة النسخة النصية')}
          </button>
        </div>
      </div>
    </div>
  );
};
