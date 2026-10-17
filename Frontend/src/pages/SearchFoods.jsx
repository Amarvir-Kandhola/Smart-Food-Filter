import ManageSearch from '@mui/icons-material/ManageSearch';
import FoodGrid, { EmptyState } from '../components/FoodGrid';
import PageHeader from '../components/PageHeader';
import SearchBar from '../components/SearchBar';
import useFoodSearch from '../hooks/useFoodSearch';

export default function SearchFoods() {
  const { results, loading, error, searched, search } = useFoodSearch();

  return (
    <>
      <PageHeader
        icon={<ManageSearch />}
        title="Search foods"
        subtitle="Search by product name, exact barcode, ingredients or allergens. Separate several ingredients or allergens with commas."
      />
      <SearchBar onSearch={search} loading={loading} />
      {searched ? (
        <FoodGrid
          foods={results}
          loading={loading}
          error={error}
          emptyTitle="No matching products"
          emptyMessage="Try a shorter name or a different search type."
        />
      ) : (
        <EmptyState title="Start with a search" message="Results appear here." />
      )}
    </>
  );
}
