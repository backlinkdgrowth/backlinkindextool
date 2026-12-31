// The search works while you type; the Search button and Enter jump back to page 1
export function SearchRow({ value, onChange, onSearch, onClear }) {
  return (
    <div className="search-row">
      <label htmlFor="fSearch">Search link</label>
      <input id="fSearch" className="input" type="search" placeholder="Paste a link or part of it" autoComplete="off"
        value={value} onChange={e => onChange(e.target.value)} onKeyDown={e => { if (e.key === "Enter") onSearch(); }} />
      <button type="button" id="searchBtn" className="btn" onClick={onSearch}>Search</button>
      <button type="button" id="clearFilters" className="btn ghost" onClick={onClear}>Clear filters</button>
    </div>
  );
}
