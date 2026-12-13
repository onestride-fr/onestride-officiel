"""Align the regular-level strength dose in the official and Demo builds."""

def regular_series(html):
    def edit(old, new):
        nonlocal html
        assert html.count(old) == 1, old
        html = html.replace(old, new, 1)
    edit("function plannedSets(p,k,now=Date.now()){",
         "function strideRegularSeries(){return d.level==='regular'&&!strideJunior();}\nfunction plannedSets(p,k,now=Date.now()){")
    old = """ if(p.focus==='maintenance'&&!priority)n=2;
 if(['fat','sport','endurance','mobility'].includes(p.focus)&&!growth&&!compound)n=2;
 if(!compound&&phase==='base'&&!growth)n=2;
 if(!beginner&&!last&&phase==='base'&&!compound)n=Math.min(n,2);"""
    edit(old, " if(!strideRegularSeries()){\n"+old+"\n }")
    edit(" const basePool=new Set(pool),extras=", " const preferThree=strideRegularSeries()&&factor===1;\n const basePool=new Set(pool),extras=")
    edit("if(optional)desired=Math.min(desired,2);", "if(optional)desired=Math.min(desired,preferThree?3:2);")
    edit(""" // Establish exercise coverage before spending remaining time and muscle budget on extra sets.
 for(const row of rows.filter(x=>!x.optional)){if(rows.filter(x=>x.n>0).length>=maxExercises)break;const n=Math.min(2,row.desired);if(fits(row,n))assign(row,n)}""",
         """ // A regular workout prioritizes three sets on its main work over adding more exercises.
 const main=rows.filter(x=>!x.optional);
 if(preferThree)for(const row of main){if(main.filter(x=>x.n>0).length>=maxExercises)break;if(row.desired>=3&&fits(row,3))assign(row,3)}
 const threeAllocated=preferThree&&main.some(x=>x.n>=3);
 for(const row of main){if(main.filter(x=>x.n>0).length>=maxExercises)break;if(row.n||(threeAllocated&&row.desired>=3))continue;const n=Math.min(2,row.desired);if(fits(row,n))assign(row,n)}""")
    edit("""  const pattern=movementPatterns[row.k];if(usedPatterns.has(pattern)||row.desired<2||!fits(row,2))continue;
  assign(row,2);usedPatterns.add(pattern);extraCount++;""",
         """  const pattern=movementPatterns[row.k],n=preferThree?Math.min(row.desired,3):2;
  if(usedPatterns.has(pattern)||n<2||row.desired<n||!fits(row,n))continue;
  assign(row,n);usedPatterns.add(pattern);extraCount++;""")
    return html
