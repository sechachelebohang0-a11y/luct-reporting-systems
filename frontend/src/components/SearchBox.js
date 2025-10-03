import React from 'react';

function SearchBox({ searchTerm, onSearchChange, placeholder = "Search...", filters = null }) {
  return (
    <div className="card mb-4">
      <div className="card-body">
        <div className="row align-items-center">
          <div className="col-md-6">
            <div className="input-group">
              <span className="input-group-text">
                <i className="fas fa-search"></i>
              </span>
              <input
                type="text"
                className="form-control"
                placeholder={placeholder}
                value={searchTerm}
                onChange={(e) => onSearchChange(e.target.value)}
              />
            </div>
          </div>
          {filters && (
            <div className="col-md-6">
              {filters}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default SearchBox;