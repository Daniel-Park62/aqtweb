<script>

  let { label = "메뉴", items = [], onSelect, userLvl = 3  } = $props();
  // let isOpen = $state(false);

  function handleSelect(component) {
    onSelect(component); // 부모에게 선택된 컴포넌트 전달
    // isOpen = false;
  }
  
</script>

<div class="dropdown group">
  <button >{label}</button>

  <!-- {#if isOpen} -->
    <ul class="menu bg-gray-800 hidden group-hover:block">
      {#each items as item}
        <li>
          <button disabled={ userLvl < (item?.viewp ?? 0)  }  class="text-gray-100 hover:bg-gray-500 hover:font-bold" onclick={() => handleSelect(item)}>
            {item.nm}
          </button>
        </li>
      {/each}
    </ul>
  <!-- {/if} -->
</div>

<style>
  .dropdown {
    position: relative;
    display: inline-block;
  }

  .dropdown > button {
    @apply  bg-gray-800 text-gray-100 hover:text-white text-[12px] font-semibold py-2 px-2 
             border border-gray-700 rounded shadow min-w-28 ;
  }

  .menu {
    position: absolute;
    top: 80% ;
    border: none; 
    border-radius: 5px;
    padding: 10px;
    list-style: none;
    margin: 5px 0;
    min-width: 100px;
    z-index: 11;
  }
  .menu button {
    width: 100%;
    text-align: left;
    padding: 8px;
    border: none;
    background: none;
    cursor: pointer;
    white-space: nowrap;
    font-size : 12px;
  }

</style>
