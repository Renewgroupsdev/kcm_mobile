import { createContext, useContext } from 'react';
import { NavConfig } from './buildNavigation';

const EMPTY: NavConfig = { tabs: [], menu: [], quickActions: [] };
export const NavConfigContext = createContext<NavConfig>(EMPTY);

/** Tabs / More menu / quick actions built for the logged-in user. */
export const useNavConfig = (): NavConfig => useContext(NavConfigContext);
