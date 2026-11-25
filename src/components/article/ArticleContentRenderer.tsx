import { DataChart } from '@/components/ui/DataChart';

interface ContentSegment {
  type: 'html' | 'chart';
  html?: string;
  chart?: {
    title: string;
    chartType: 'bar' | 'line';
    unit: string;
    source: string;
    data: { label: string; value: number }[];
  };
}

function getAttr(attrString: string, name: string): string {
  const single = attrString.match(new RegExp(`${name}='([^']*)'`, 'i'));
  if (single) return single[1];
  const dbl = attrString.match(new RegExp(`${name}="([^"]*)"`, 'i'));
  if (dbl) return dbl[1];
  return '';
}

function decodeAttrEntities(str: string): string {
  return str
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function addDeterministicHeadingIds(html: string): string {
  const seenIds = new Map<string, number>();
  return html.replace(/<h([23])(\s[^>]*)?>([\s\S]*?)<\/h\1>/gi, (full, level, attrs = '', inner) => {
    const text = inner.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (!text) return full;
    const baseId =
      text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'section';
    const count = seenIds.get(baseId) || 0;
    seenIds.set(baseId, count + 1);
    const id = count === 0 ? baseId : `${baseId}-${count}`;
    const cleanedAttrs = (attrs || '').replace(/\sid=(?:"[^"]*"|'[^']*')/gi, '');
    return `<h${level} id="${id}"${cleanedAttrs}>${inner}</h${level}>`;
  });
}

function parseContentSegments(rawHtml: string): ContentSegment[] {
  if (!rawHtml) return [];
  const withIds = addDeterministicHeadingIds(rawHtml);
  const chartDivRegex = /<div\b([^>]*data-chart=(?:"true"|'true')[^>]*)>([\s\S]*?)<\/div>/gi;

  const segments: ContentSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = chartDivRegex.exec(withIds)) !== null) {
    if (match.index > lastIndex) {
      const htmlChunk = withIds.slice(lastIndex, match.index);
      if (htmlChunk.trim()) segments.push({ type: 'html', html: htmlChunk });
    }

    const attrs = match[1];
    try {
      const rawData = decodeAttrEntities(getAttr(attrs, 'data-chart-data') || '[]');
      const parsedData = JSON.parse(rawData);
      segments.push({
        type: 'chart',
        chart: {
          title: decodeAttrEntities(getAttr(attrs, 'data-chart-title') || 'Data Visualisation'),
          chartType: getAttr(attrs, 'data-chart-type') === 'line' ? 'line' : 'bar',
          unit: decodeAttrEntities(getAttr(attrs, 'data-chart-unit') || ''),
          source: decodeAttrEntities(getAttr(attrs, 'data-chart-source') || ''),
          data: Array.isArray(parsedData) ? parsedData : [],
        },
      });
    } catch {
      segments.push({ type: 'html', html: match[0] });
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < withIds.length) {
    const tail = withIds.slice(lastIndex);
    if (tail.trim()) segments.push({ type: 'html', html: tail });
  }

  return segments;
}

export function ArticleContentRenderer({ html }: { html: string }) {
  const segments = parseContentSegments(html);

  return (
    <div className="article-body">
      {segments.map((seg, idx) =>
        seg.type === 'chart' && seg.chart ? (
          <DataChart
            key={`chart-${idx}`}
            title={seg.chart.title}
            type={seg.chart.chartType}
            unit={seg.chart.unit}
            source={seg.chart.source}
            data={seg.chart.data}
          />
        ) : (
          <div key={`html-${idx}`} dangerouslySetInnerHTML={{ __html: seg.html || '' }} />
        )
      )}
    </div>
  );
}
