<script>
  let  {
    totalItems = 1000,
    itemsPerPage = $bindable(20), 
    currentPage = 1,
    pageGroupSize = 5,
    onChange = $bindable()
  } = $props() ;
  // 총 페이지 수 계산 (반응형)
  const totalPages = $derived.by(() => Math.ceil(totalItems / itemsPerPage) || 1);

  // 현재 페이지 그룹의 시작 페이지 계산
  const startPage = $derived.by(() => {
    const current = currentPage;
    const size = pageGroupSize;
    return Math.floor((current - 1) / size) * size + 1;
  });

  // 현재 페이지 그룹의 끝 페이지 계산
  const endPage = $derived.by(() => {
    const currentEnd = startPage + pageGroupSize - 1;
    return Math.min(currentEnd, totalPages);
  });

  // 페이지 변경 핸들러
  function handlePageChange(page) {
    if (page >= 1 && page <= totalPages && page !== currentPage) {
      currentPage = page;
      onChange?.({ page, itemsPerPage });
    }
  }
</script>

<nav class="pagination">
  <span>Page크기 <input type="number" min="1" max="1000" class="w-16 text-center" bind:value={itemsPerPage} /></span>  
  <!-- 이전 버튼 -->
  <button
    class="arrow prev"
    disabled={currentPage === 1}
    on:click={() => handlePageChange(currentPage - 1)}
  >
    &laquo;
  </button>

  <!-- 첫 페이지 및 생략 표시 -->
  {#if startPage > 1}
    <button on:click={() => handlePageChange(1)}>1</button>
    {#if startPage > 2}
      <span class="ellipsis">...</span>
    {/if}
  {/if}

  <!-- 페이지 번호 목록 -->
  {#each Array.from({ length: endPage - startPage + 1 }, (_, i) => startPage + i) as page}
    <button
      class:active={page === currentPage}
      on:click={() => handlePageChange(page)}
    >
      {page}
    </button>
  {/each}

  <!-- 마지막 페이지 및 생략 표시 -->
  {#if endPage < totalPages}
    {#if endPage < totalPages - 1}
      <span class="ellipsis">...</span>
    {/if}
    <button on:click={() => handlePageChange(totalPages)}>{(totalPages).toLocaleString()}</button>
  {/if}

  <!-- 다음 버튼 -->
  <button
    class="arrow next"
    disabled={currentPage === totalPages}
    on:click={() => handlePageChange(currentPage + 1)}
  >
    &raquo;
  </button>

</nav>

<style>
  .pagination {
    @apply flex justify-start gap-2 px-2 py-1 mb-1 bg-slate-200 border-gray-300 
    rounded border items-baseline text-[10px] font-bold ;
/*     
    display: flex;
    align-items: center;
    gap: 5px;
    background: #fff;
    padding: 4px 2px;
    border-radius: 10px;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
    font-size: 11px;
    font-weight: 500; */
  }

  button {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 25px;
    height: 20px;
    font-size: 12px;
    font-weight: 500;
    border: none;
    background: transparent;
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  button:hover:not(:disabled) {
    background-color: #e8e8e8;
    color: #007bff;
  }

  button.active {
    background-color: #007bff;
    color: #fff;
  }

  button:disabled {
    color: #ccc;
    cursor: not-allowed;
  }

  button.arrow {
    font-size: 18px;
    font-weight: bold;
  }

  .ellipsis {
    color: #999;
    padding: 0 5px;
    user-select: none;
  }
</style>