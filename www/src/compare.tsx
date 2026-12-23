import results from './data/engines.json';
import type { Results } from './lib/engines';
import { mount } from './mount';
import { ComparePage } from './pages/compare';

mount(<ComparePage results={results as Results} />);
