/** Stable ids used across seed files and tests. */
export const ID = {
  company: 'co1', branch: 'br1',
  storeMain: 'st-main', storeS1: 'st-site1', storeS2: 'st-site2',
  site1: 'site1', site2: 'site2', site3: 'site3',
  custA: 'cust-a', custB: 'cust-b', custC: 'cust-c', custD: 'cust-d', custE: 'cust-e',
  craneA: 'veh-crane-a', craneD: 'veh-crane-d', truckB: 'veh-truck-b', truckE: 'veh-truck-e', jcbC: 'veh-jcb-c', jcbF: 'veh-jcb-f',
  poclainG: 'veh-poclain-g', poclainH: 'veh-poclain-h', truckX1: 'veh-truck-x1', truckX2: 'veh-truck-x2', repairV: 'veh-repair', soldV: 'veh-sold',
  uMD: 'u-md', uChief: 'u-chief', uAcc: 'u-acc', uSite: 'u-site', uStore: 'u-store', uStores: 'u-stores', uPurchase: 'u-purchase',
  uOperator: 'u-operator', uDriver: 'u-driver', uEmployee: 'u-employee', uFront: 'u-front',
} as const;

/** Map centres of the main store and the three project sites. */
export const siteCenters = {
  main: { lat: 12.9675, lng: 79.9419 },
  site1: { lat: 12.8348, lng: 79.9535 }, // Oragadam
  site2: { lat: 12.8806, lng: 80.0118 }, // Irungattukottai
  site3: { lat: 13.0975, lng: 80.2967 }, // Chennai Port
};
