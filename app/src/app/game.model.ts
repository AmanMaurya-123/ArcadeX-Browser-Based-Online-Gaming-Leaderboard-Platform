export const genres = ['Action','Racing','Adventure','Puzzle','Sports','Arcade','Simulation','Strategy'] as const;
export type GameGenre = typeof genres[number];
export interface GameItem {
 id: string; title: string; genre: GameGenre; description: string; thumbnail: string;
 previewVideoUrl: string; gameUrl: string; featured: boolean; isNew: boolean;
}
export const demoGames: GameItem[] = [
 ['neon-drift','Neon Drift: Cyber Circuit','Racing'],
 ['void-runner','Void Runner X','Action'],
 ['starforge','Starforge Strikers','Arcade'],
 ['chrono-prism','Chrono Prism','Puzzle'],
 ['apex-strikers','Apex Strikers 3D','Sports'],
 ['aether-isles','Aether Isles Odyssey','Adventure'],
 ['skyline-harbor','Skyline Harbor Sim','Simulation'],
 ['mech-grid','Mech Grid Tactics','Strategy']
].map(([id,title,genre],i)=>({id,title,genre:genre as GameGenre,description:'An ArcadeX concept game. Playable game and recorded gameplay assets can be added by the administrator.',thumbnail:'assets/'+id+'.svg',previewVideoUrl:'',gameUrl:'',featured:i<3,isNew:i>=5}));
