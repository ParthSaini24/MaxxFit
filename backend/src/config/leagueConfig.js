const XP_RULE_VERSION = 1;
const MAX_DAILY_EARNED_XP = 102;

const XP_RULES = {
  REWARDS: {
    WORKOUT: 20,
    CALORIES: 20,
    WATER: 10,
    SLEEP: 2,
    STREAK_30: 50
  },
  PENALTIES: {
    WORKOUT: -15,
    CALORIES: -15,
    WATER: -5,
    SLEEP: 0
  }
};

const LEAGUES = [
  { id: 'rookie_1', name: 'Rookie I', tier: 'Rookie', level: 1, minXP: 0, maxXP: 100, badge: 'rookie-1', color: '#8E44AD' },
  { id: 'rookie_2', name: 'Rookie II', tier: 'Rookie', level: 2, minXP: 101, maxXP: 200, badge: 'rookie-2', color: '#8E44AD' },
  { id: 'rookie_3', name: 'Rookie III', tier: 'Rookie', level: 3, minXP: 201, maxXP: 300, badge: 'rookie-3', color: '#8E44AD' },
  
  { id: 'lifter_1', name: 'Lifter I', tier: 'Lifter', level: 1, minXP: 301, maxXP: 450, badge: 'lifter-1', color: '#3498DB' },
  { id: 'lifter_2', name: 'Lifter II', tier: 'Lifter', level: 2, minXP: 451, maxXP: 600, badge: 'lifter-2', color: '#3498DB' },
  { id: 'lifter_3', name: 'Lifter III', tier: 'Lifter', level: 3, minXP: 601, maxXP: 750, badge: 'lifter-3', color: '#3498DB' },
  
  { id: 'athlete_1', name: 'Athlete I', tier: 'Athlete', level: 1, minXP: 751, maxXP: 950, badge: 'athlete-1', color: '#2ECC71' },
  { id: 'athlete_2', name: 'Athlete II', tier: 'Athlete', level: 2, minXP: 951, maxXP: 1150, badge: 'athlete-2', color: '#2ECC71' },
  { id: 'athlete_3', name: 'Athlete III', tier: 'Athlete', level: 3, minXP: 1151, maxXP: 1350, badge: 'athlete-3', color: '#2ECC71' },
  
  { id: 'warrior_1', name: 'Warrior I', tier: 'Warrior', level: 1, minXP: 1351, maxXP: 1600, badge: 'warrior-1', color: '#E67E22' },
  { id: 'warrior_2', name: 'Warrior II', tier: 'Warrior', level: 2, minXP: 1601, maxXP: 1850, badge: 'warrior-2', color: '#E67E22' },
  { id: 'warrior_3', name: 'Warrior III', tier: 'Warrior', level: 3, minXP: 1851, maxXP: 2100, badge: 'warrior-3', color: '#E67E22' },
  
  { id: 'beast_1', name: 'Beast I', tier: 'Beast', level: 1, minXP: 2101, maxXP: 2400, badge: 'beast-1', color: '#E74C3C' },
  { id: 'beast_2', name: 'Beast II', tier: 'Beast', level: 2, minXP: 2401, maxXP: 2700, badge: 'beast-2', color: '#E74C3C' },
  { id: 'beast_3', name: 'Beast III', tier: 'Beast', level: 3, minXP: 2701, maxXP: 2999, badge: 'beast-3', color: '#E74C3C' },
  
  { id: 'titan_1', name: 'Titan I', tier: 'Titan', level: 1, minXP: 3000, maxXP: 3499, badge: 'titan-1', color: '#9B59B6' },
  { id: 'titan_2', name: 'Titan II', tier: 'Titan', level: 2, minXP: 3500, maxXP: 3999, badge: 'titan-2', color: '#9B59B6' },
  { id: 'titan_3', name: 'Titan III', tier: 'Titan', level: 3, minXP: 4000, maxXP: 4499, badge: 'titan-3', color: '#9B59B6' },
  { id: 'titan_4', name: 'Titan IV', tier: 'Titan', level: 4, minXP: 4500, maxXP: 4999, badge: 'titan-4', color: '#9B59B6' },
  
  { id: 'alpha', name: 'Alpha', tier: 'Alpha', level: 1, minXP: 5000, maxXP: 5999, badge: 'alpha', color: '#1ABC9C' },
  { id: 'elite', name: 'Elite', tier: 'Elite', level: 1, minXP: 6000, maxXP: 7499, badge: 'elite', color: '#F1C40F' },
  { id: 'legend', name: 'Legend', tier: 'Legend', level: 1, minXP: 7500, maxXP: 8999, badge: 'legend', color: '#E67E22' },
  { id: 'maxxfit_legend', name: 'MaxxFit Legend', tier: 'Legend', level: 2, minXP: 9000, maxXP: Infinity, badge: 'maxxfit-legend', color: '#FFD700' }
];

/**
 * Returns complete league metadata object for given XP amount
 * @param {number} xp
 * @returns {object} League metadata
 */
const getLeagueByXP = (xp = 0) => {
  const currentXP = Math.max(0, xp);
  if (currentXP >= 9000) {
    return LEAGUES[LEAGUES.length - 1]; // MaxxFit Legend
  }
  const found = LEAGUES.find(league => currentXP >= league.minXP && currentXP <= league.maxXP);
  return found || LEAGUES[0];
};

/**
 * Returns league metadata object by id
 * @param {string} id
 * @returns {object} League metadata
 */
const getLeagueById = (id) => {
  return LEAGUES.find(l => l.id === id) || LEAGUES[0];
};

/**
 * Calculates number of stars for MaxxFit Legend (9000+ XP)
 * @param {number} xp
 * @returns {number}
 */
const calculateStars = (xp = 0) => {
  if (xp < 9000) return 0;
  return Math.floor((xp - 9000) / 100);
};

/**
 * Formats title with star emojis if MaxxFit Legend
 * @param {number} xp
 * @returns {string}
 */
const getFormattedLeagueTitle = (xp = 0) => {
  const league = getLeagueByXP(xp);
  if (league.id === 'maxxfit_legend') {
    const stars = calculateStars(xp);
    if (stars > 0) {
      return `${'⭐'.repeat(stars)} ${league.name}`;
    }
    return league.name;
  }
  return league.name;
};

/**
 * Returns details of next league tier or null if max level
 * @param {number} xp
 * @returns {object|null}
 */
const getNextLeague = (xp = 0) => {
  const currentLeague = getLeagueByXP(xp);
  const index = LEAGUES.findIndex(l => l.id === currentLeague.id);
  if (index < 0 || index >= LEAGUES.length - 1) {
    return null; // Top league reached
  }
  return LEAGUES[index + 1];
};

/**
 * Returns remaining XP needed to promote to next league tier
 * @param {number} xp
 * @returns {number}
 */
const getRemainingXP = (xp = 0) => {
  const currentXP = Math.max(0, xp);
  const nextLeague = getNextLeague(currentXP);
  if (!nextLeague) return 0;
  return Math.max(0, nextLeague.minXP - currentXP);
};

/**
 * Compares two league IDs by hierarchy rank
 * @param {string} leagueAId
 * @param {string} leagueBId
 * @returns {number} positive if A > B, negative if A < B, 0 if A == B
 */
const compareLeagues = (leagueAId, leagueBId) => {
  const indexA = LEAGUES.findIndex(l => l.id === leagueAId);
  const indexB = LEAGUES.findIndex(l => l.id === leagueBId);
  return indexA - indexB;
};

module.exports = {
  XP_RULE_VERSION,
  MAX_DAILY_EARNED_XP,
  XP_RULES,
  LEAGUES,
  getLeagueByXP,
  getLeagueById,
  calculateStars,
  getFormattedLeagueTitle,
  getNextLeague,
  getRemainingXP,
  compareLeagues
};
