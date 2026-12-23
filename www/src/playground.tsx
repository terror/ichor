import { readCode } from './lib/links';
import { mount } from './mount';
import { PlaygroundPage } from './pages/playground';

addEventListener('hashchange', () => location.reload());

mount(<PlaygroundPage code={readCode(location.hash)} />);
