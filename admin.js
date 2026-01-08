document.addEventListener('DOMContentLoaded', () => {
    const unitsContainer = document.getElementById('units-table-container');
    const editFormContainer = document.getElementById('edit-form-container');
    const editForm = document.getElementById('edit-form');
    const cancelEditBtn = document.getElementById('cancel-edit');
    const editingUnitTypeSpan = document.getElementById('editing-unit-type');

    let allUnits = [];

    async function fetchAndDisplayUnits() {
        try {
            const response = await fetch('/api/units');
            if (!response.ok) throw new Error('Failed to fetch units');
            const data = await response.json();
            allUnits = data.units;
            renderTable(allUnits);
        } catch (error) {
            unitsContainer.innerHTML = `<p style="color: red;">Error: ${error.message}</p>`;
        }
    }

    function renderTable(units) {
        let tableHTML = `
            <table>
                <thead>
                    <tr>
                        <th>Type</th>
                        <th>HP</th>
                        <th>Attack</th>
                        <th>Move</th>
                        <th>Range</th>
                        <th>Cost</th>
                        <th>Bounty</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
        `;
        units.forEach(unit => {
            tableHTML += `
                <tr>
                    <td>${unit.type}</td>
                    <td>${unit.hp}</td>
                    <td>${unit.attack}</td>
                    <td>${unit.move}</td>
                    <td>${unit.range}</td>
                    <td>${unit.cost}</td>
                    <td>${unit.bounty || 0}</td>
                    <td><button class="edit-btn" data-type="${unit.type}">Edit</button></td>
                </tr>
            `;
        });
        tableHTML += `</tbody></table>`;
        unitsContainer.innerHTML = tableHTML;
    }

    function showEditForm(unitType) {
        const unit = allUnits.find(u => u.type === unitType);
        if (!unit) return;

        editingUnitTypeSpan.textContent = unit.type;
        document.getElementById('edit-type').value = unit.type;
        document.getElementById('edit-hp').value = unit.hp;
        document.getElementById('edit-attack').value = unit.attack;
        document.getElementById('edit-move').value = unit.move;
        document.getElementById('edit-range').value = unit.range;
        document.getElementById('edit-cost').value = unit.cost;
        document.getElementById('edit-bounty').value = unit.bounty || 0;

        editFormContainer.style.display = 'block';
    }

    function hideEditForm() {
        editFormContainer.style.display = 'none';
    }

    unitsContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('edit-btn')) {
            const unitType = e.target.dataset.type;
            showEditForm(unitType);
        }
    });

    editForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(editForm);
        const updatedUnit = Object.fromEntries(formData.entries());
        
        updatedUnit.bounty = Number(updatedUnit.bounty);

        try {
            const response = await fetch('/api/units', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(updatedUnit),
            });
            if (!response.ok) {
                 const errorData = await response.json();
                 throw new Error(errorData.message || 'Failed to save changes.');
            }
            hideEditForm();
            await fetchAndDisplayUnits();
        } catch (error) {
            alert(`Error saving: ${error.message}`);
        }
    });

    cancelEditBtn.addEventListener('click', hideEditForm);

    fetchAndDisplayUnits();
});