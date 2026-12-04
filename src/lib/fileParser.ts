// Parser for lua, txt, and json files
// Supports formats from provided examples

export interface ParsedItem {
  key: string;
  label: string;
  url: string;
  mediaType: 'picture' | 'gif' | 'video';
}

export interface ParsedData {
  pictures: ParsedItem[];
  gifs: ParsedItem[];
  videos: ParsedItem[];
}

function detectMediaType(url: string): 'picture' | 'gif' | 'video' {
  const lowerUrl = url.toLowerCase();
  if (lowerUrl.includes('.gif')) return 'gif';
  if (lowerUrl.includes('.mp4') || lowerUrl.includes('.webm') || lowerUrl.includes('.mov') || lowerUrl.includes('.avi')) return 'video';
  return 'picture';
}

// JSON arrays without categories are always pictures, regardless of URL extension.
function parseJSON(content: string): ParsedData {
  const data = JSON.parse(content);
  const result: ParsedData = { pictures: [], gifs: [], videos: [] };

  if (Array.isArray(data)) {
    result.pictures = data.map(item => ({
      key: item.name || item.key || item.label || '',
      label: item.label || item.name || item.key || '',
      url: item.url || item.image || item.link || '',
      mediaType: 'picture' as const,
    }));
    return result;
  }

  if (data.pictures && Array.isArray(data.pictures)) {
    result.pictures = data.pictures.map((item: any) => ({
      key: item.name || item.key || '',
      label: item.name || item.label || '',
      url: item.url || item.image || item.link || '',
      mediaType: 'picture' as const
    }));
  }

  if (data.gifs && Array.isArray(data.gifs)) {
    result.gifs = data.gifs.map((item: any) => ({
      key: item.name || item.key || '',
      label: item.name || item.label || '',
      url: item.url || item.image || item.link || '',
      mediaType: 'gif' as const
    }));
  }

  if (data.videos && Array.isArray(data.videos)) {
    result.videos = data.videos.map((item: any) => ({
      key: item.name || item.key || '',
      label: item.name || item.label || '',
      url: item.url || item.video || item.link || '',
      mediaType: 'video' as const
    }));
  }

  return result;
}

// Parse Lua/TXT format: database.pictures = { [key] = { label, image } }
function parseLuaTxt(content: string): ParsedData {
  const result: ParsedData = { pictures: [], gifs: [], videos: [] };

  // Match pictures section
  const picturesMatch = content.match(/(?:database\.)?pictures\s*=\s*(?:--[^\n]*)?\s*\{([\s\S]*?)(?:\n\}|\n\n)/);
  if (picturesMatch) {
    const itemRegex = /\["([^"]+)"\]\s*=\s*\{[^}]*label\s*=\s*"([^"]+)"[^}]*image\s*=\s*"([^"]+)"[^}]*\}/g;
    let match;
    while ((match = itemRegex.exec(picturesMatch[1])) !== null) {
      result.pictures.push({
        key: match[1],
        label: match[2],
        url: match[3],
        mediaType: 'picture'
      });
    }
  }

  // Match videos section
  const videosMatch = content.match(/(?:database\.)?videos\s*=\s*(?:--[^\n]*)?\s*\{([\s\S]*?)(?:\n\}|\n\n)/);
  if (videosMatch) {
    const itemRegex = /\["([^"]+)"\]\s*=\s*\{[^}]*label\s*=\s*"([^"]+)"[^}]*video\s*=\s*"([^"]+)"[^}]*\}/g;
    let match;
    while ((match = itemRegex.exec(videosMatch[1])) !== null) {
      result.videos.push({
        key: match[1],
        label: match[2],
        url: match[3],
        mediaType: 'video'
      });
    }
  }

  // Match gifs section
  const gifsMatch = content.match(/(?:database\.)?gifs\s*=\s*(?:--[^\n]*)?\s*\{([\s\S]*?)(?:\n\}|\n\n|$)/);
  if (gifsMatch) {
    const itemRegex = /\["([^"]+)"\]\s*=\s*\{[^}]*label\s*=\s*"([^"]+)"[^}]*image\s*=\s*"([^"]+)"[^}]*\}/g;
    let match;
    while ((match = itemRegex.exec(gifsMatch[1])) !== null) {
      result.gifs.push({
        key: match[1],
        label: match[2],
        url: match[3],
        mediaType: 'gif'
      });
    }
  }

  return result;
}

export function parseFile(content: string, filename: string): ParsedData {
  const ext = filename.toLowerCase().split('.').pop();

  // Try JSON parse first
  if (ext === 'json') {
    try {
      return parseJSON(content);
    } catch (e) {
      console.error('Failed to parse as JSON:', e);
      throw new Error('Formato JSON inválido');
    }
  }

  // For lua and txt, use the lua parser
  if (ext === 'lua' || ext === 'txt') {
    return parseLuaTxt(content);
  }

  throw new Error('Formato de ficheiro não suportado. Use .lua, .txt ou .json');
}

// Generate Lua export format
export function generateLuaExport(pictures: ParsedItem[], gifs: ParsedItem[], videos: ParsedItem[]): string {
  let lua = '-- Complete Database Export\n\nlocal database = {}\n\n';

  // Pictures
  lua += '-- Pictures\ndatabase.pictures = -- FiveManage Images\n{\n';
  pictures.forEach((item, idx) => {
    lua += `    ["${item.key}"] = {\n`;
    lua += `        label = "${item.label}",\n`;
    lua += `        image = "${item.url}"\n`;
    lua += `    }${idx < pictures.length - 1 ? ',' : ''}\n`;
  });
  lua += '}\n\n';

  // Videos
  lua += '-- Videos\ndatabase.videos = -- FiveManage Videos\n{\n';
  videos.forEach((item, idx) => {
    lua += `    ["${item.key}"] = {\n`;
    lua += `        label = "${item.label}",\n`;
    lua += `        video = "${item.url}"\n`;
    lua += `    }${idx < videos.length - 1 ? ',' : ''}\n`;
  });
  lua += '}\n\n';

  // Gifs
  lua += '-- Gifs\ndatabase.gifs = -- FiveManage Gifs\n{\n';
  gifs.forEach((item, idx) => {
    lua += `    ["${item.key}"] = {\n`;
    lua += `        label = "${item.label}",\n`;
    lua += `        image = "${item.url}"\n`;
    lua += `    }${idx < gifs.length - 1 ? ',' : ''}\n`;
  });
  lua += '}\n\n';

  lua += 'return database';

  return lua;
}

// Generate JSON export format
export function generateJsonExport(pictures: ParsedItem[], gifs: ParsedItem[], videos: ParsedItem[]): object {
  return {
    pictures: pictures.map(p => ({ name: p.key, url: p.url })),
    videos: videos.map(v => ({ name: v.key, url: v.url })),
    gifs: gifs.map(g => ({ name: g.key, url: g.url }))
  };
}
