
const LoadMoreDataBtn = ({state,fetchDataFun,additionalParam}) => {

  if(state !== null && state.totalDocs > state.results.length) {

    return (
      <button onClick={()=>fetchDataFun({...additionalParam,page:state.page+1})} className="mx-auto mt-8 flex items-center gap-2 rounded-full border border-border px-6 py-2.5 text-base font-medium text-black transition-colors hover:bg-secondary">Load more</button>
    )
  }

 
}

export default LoadMoreDataBtn