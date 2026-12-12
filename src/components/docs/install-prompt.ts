// The install prompt: what a coding agent is told to install LayerFS. The same prompt as the
// LayerFS README's Install section; the guide it names is docs/install/README.md on main, which
// tells the agent what to ask the user first and where to stop.
import { GITHUB } from '../nav';

export const INSTALL_GUIDE = `${GITHUB}/blob/main/docs/install/README.md`;

export const prompt = `Install LayerFS by following the guide at
${INSTALL_GUIDE}`;
